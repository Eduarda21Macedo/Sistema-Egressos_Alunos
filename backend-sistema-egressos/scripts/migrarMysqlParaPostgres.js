// Copia os dados institucionais (inst_*) do MySQL antigo para o Postgres (Supabase).
// Usuários, alunos, egressos, notícias e depoimentos NÃO são copiados: serão recriados.
//
// Uso (com o schema já criado no Postgres):
//   MYSQL_URL="mysql://usuario:senha@localhost:3306/sistema_egresso" \
//   DATABASE_URL="postgresql://..." node scripts/migrarMysqlParaPostgres.js
//
// Pode rodar de novo: apaga as tabelas inst_* do Postgres e copia tudo outra vez.
require('dotenv').config({ quiet: true });
const mysql = require('mysql2/promise');
const db = require('../db');

const LOTE = 2000;

const TABELAS = [
  {
    nome: 'inst_discente',
    colunas: ['id_discente_mascarado', 'sexo', 'ano_ingresso', 'periodo_ingresso', 'status_atual'],
    ordem: 'id_discente_mascarado',
  },
  {
    nome: 'inst_situacao_periodo',
    colunas: ['id_discente_mascarado', 'ano', 'periodo', 'vinculo', 'status'],
    ordem: 'id_discente_mascarado, ano, periodo',
  },
  {
    nome: 'inst_matricula_componente',
    colunas: ['id_discente_mascarado', 'codigo_componente', 'nome_componente', 'ano_matricula',
      'periodo_matricula', 'status_matricula', 'ocorrencia'],
    ordem: 'id',
  },
  {
    nome: 'inst_status_matricula',
    colunas: ['status_matricula', 'categoria'],
    ordem: 'status_matricula',
  },
  {
    // criado_por fica nulo: os usuários antigos não são migrados
    nome: 'inst_importacao',
    colunas: ['arquivo', 'tipo', 'linhas_lidas', 'linhas_inseridas', 'linhas_ignoradas', 'criado_em'],
    ordem: 'id',
  },
];

async function main() {
  if (!process.env.MYSQL_URL) throw new Error('Defina MYSQL_URL.');
  const origem = await mysql.createConnection(process.env.MYSQL_URL);

  try {
    await db.transacao(async (cliente) => {
      await cliente.query(
        'TRUNCATE inst_importacao, inst_matricula_componente, inst_situacao_periodo, inst_discente, inst_status_matricula RESTART IDENTITY'
      );

      for (const t of TABELAS) {
        const [linhas] = await origem.query(`SELECT ${t.colunas.join(', ')} FROM ${t.nome} ORDER BY ${t.ordem}`);
        const n = t.colunas.length;

        for (let i = 0; i < linhas.length; i += LOTE) {
          const lote = linhas.slice(i, i + LOTE);
          const tuplas = lote.map((_, j) => `(${t.colunas.map((__, k) => `$${j * n + k + 1}`).join(', ')})`);
          await cliente.query(
            `INSERT INTO ${t.nome} (${t.colunas.join(', ')}) VALUES ${tuplas.join(', ')}`,
            lote.flatMap((l) => t.colunas.map((c) => l[c]))
          );
        }

        const { rows: [{ total }] } = await cliente.query(`SELECT COUNT(*) AS total FROM ${t.nome}`);
        const ok = total === linhas.length ? 'ok' : 'DIFERENTE!';
        console.log(`${t.nome}: MySQL ${linhas.length} → Postgres ${total} ${ok}`);
        if (total !== linhas.length) throw new Error(`Contagem diferente em ${t.nome}.`);
      }
    });
    console.log('Migração concluída.');
  } finally {
    await origem.end();
    await db.pool.end();
  }
}

main().catch((erro) => {
  console.error('Migração falhou, nada foi gravado:', erro.message);
  process.exitCode = 1;
});
