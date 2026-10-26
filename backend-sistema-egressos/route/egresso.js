const express = require('express');
const app = express();
const db = require('../db');
const limiteEnvio = require('../middlewares/limiteEnvio');
const upload = require('../middlewares/upload');
const xlsx = require('xlsx');
const route = express.Router();


console.log(typeof require('./route/egresso'));

app.use(express.json());
app.post('/egresso', limiteEnvio, (req, res) => {
  const {
    nome,
    matricula,
    status,
    dataIngresso,
    dataConclusao,
    cargo_atual,
    modalidade,
    nivel_cargo,
    localizacao,
    cargo_alinhado_area
  } = req.body;

  const dataIngressoFinal = dataIngresso === '' ? null : dataIngresso;
  const dataConclusaoFinal = dataConclusao === '' ? null : dataConclusao;

  console.log('Rota /egressos foi chamada!', req.body);

  db.query(
    'INSERT INTO egresso (nome, matricula, status, dataIngresso, dataConclusao, cargo_atual, modalidade,nivel_cargo,localizacao,cargo_alinhado_area) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [nome, matricula, status, dataIngressoFinal, dataConclusaoFinal, cargo_atual, modalidade,nivel_cargo,localizacao,cargo_alinhado_area],
    (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao cadastrar egresso' });
      } else {
        console.log('SUCESSO:', resultado);
        res.status(201).json({ mensagem: 'Egresso cadastrado com sucesso!', id: resultado.insertId });
      }
    }
  );
});

app.get('/egresso', (req, res) => {
  db.query('SELECT * FROM egresso', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar egresso' });
    } else {
      res.status(200).json(resultado);
    }
  });

});






app.post('/egressoconcluido', upload.single('arquivo'), (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const egressoconcluido= workbook.SheetNames[0];
    const planilha = workbook.Sheets[egressoconcluido];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    const linhasFiltradas = linhas.filter((linha) =>
      linha.status === 'CONCLUÍDO' 
    );

    if (linhasFiltradas.length === 0) {
      return res.status(400).json({ erro: 'Nenhuma linha válida (CONCLUÍDO) encontrada na planilha.' });
    }

    const valores = linhasFiltradas.map((linha) => [
      linha.ano,
      linha.periodo,
      linha.ano_ingresso,
      linha.periodo_ingresso,
      linha.id_discente_mascarado,
      linha.vinculo,
      linha.status
    ]);

    const sql = 'INSERT INTO egressoconcluido (ano,	periodo,	ano_ingresso,	periodo_ingresso,	id_discente_mascarado,	vinculo,	status) VALUES ?';

    db.query(sql, [valores], (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao importar histórico institucional' });
      } else {
        console.log('SUCESSO:', resultado);
        res.status(200).json({ mensagem: `Importação concluída: ${resultado.affectedRows} linhas inseridas de ${linhas.length} no total.` });
      }
    });
  } catch (erro) {
    console.log('ERRO ao processar arquivo:', erro);
    res.status(500).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }

}
)

const norm = (s) =>
  (s ?? '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();

app.post('/egresso-institucional', upload.single('arquivo'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ erro: 'Arquivo não recebido. O campo deve se chamar "arquivo".' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const planilha = workbook.Sheets[workbook.SheetNames[0]];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    // acha as colunas pelo nome, ignorando acento, maiúscula e espaços
    const chaves = Object.keys(linhas[0] || {});
    const colStatus = chaves.find((k) => norm(k).includes('STATUS'));
    const colId = chaves.find((k) => norm(k).includes('ID_DISCENTE'));

    const concluidos = linhas.filter(
      (l) => colId && l[colId] && norm(l[colStatus]).startsWith('CONCLU')
    );

    if (concluidos.length === 0) {
      return res.status(400).json({
        erro: 'Nenhum discente concluído encontrado.',
        totalLinhas: linhas.length,
        colunasEncontradas: chaves,
        colunaStatusUsada: colStatus,
        colunaIdUsada: colId,
        valoresDeStatus: [...new Set(linhas.map((l) => l[colStatus]))].slice(0, 20),
      });
    }

    const valores = concluidos.map((l) => [
      l[colId],
      l.sexo ?? null,
      l.ano_ingresso ?? null,
      l.periodo_ingresso ?? null,
      l[colStatus],
      l.ano_conclusao ?? null,
    ]);

    const sql = `
      INSERT INTO egresso_institucional
        (id_discente_mascarado, sexo, ano_ingresso, periodo_ingresso, status_atual, ano_conclusao)
      VALUES ?
      ON DUPLICATE KEY UPDATE
        sexo = VALUES(sexo),
        ano_ingresso = VALUES(ano_ingresso),
        periodo_ingresso = VALUES(periodo_ingresso),
        status_atual = VALUES(status_atual),
        ano_conclusao = COALESCE(VALUES(ano_conclusao), ano_conclusao)
    `;

    db.query(sql, [valores], (erro) => {
      if (erro) {
        console.log('ERRO:', erro);
        return res.status(500).json({ erro: 'Erro ao importar egressos', detalhe: erro.sqlMessage });
      }

      // preenche o ano de conclusão com o último ano de matrícula, onde estiver vazio
      const sqlAno = `
        UPDATE egresso_institucional e
        JOIN (
          SELECT id_discente_mascarado, MAX(ano_matricula) AS ano
          FROM dadosinstitucional
          GROUP BY id_discente_mascarado
        ) m ON m.id_discente_mascarado = e.id_discente_mascarado
        SET e.ano_conclusao = m.ano
        WHERE e.ano_conclusao IS NULL
      `;
      db.query(sqlAno, (erro2) => {
        if (erro2) console.log('Aviso ao deduzir ano de conclusão:', erro2.sqlMessage);
        res.status(200).json({
          mensagem: `${concluidos.length} egressos importados de ${linhas.length} linhas.`,
        });
      });
    });
  } catch (erro) {
    console.log('ERRO ao processar arquivo:', erro);
    res.status(500).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }
});

// concluídos por ano, com divisão por sexo
app.get('/egresso-institucional/por-ano', (req, res) => {
  const sql = `
    SELECT
      ano_conclusao AS ano,
      COUNT(*) AS quantidade,
      SUM(UPPER(sexo) IN ('F', 'FEMININO')) AS feminino,
      SUM(UPPER(sexo) IN ('M', 'MASCULINO')) AS masculino
    FROM egresso_institucional
    WHERE ano_conclusao IS NOT NULL
    GROUP BY ano_conclusao
    ORDER BY ano_conclusao
  `;
  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({
        erro: 'Erro ao buscar egressos por ano',
        detalhe: erro.sqlMessage,
      });
    }
    res.status(200).json(resultado);
  });
});

module.exports = route;