const { Pool, types } = require('pg');

// COUNT/SUM do Postgres voltam como bigint/numeric, que o driver entrega como string.
// Os valores deste sistema cabem com folga em Number, então convertemos direto.
types.setTypeParser(20, (v) => (v === null ? null : Number(v)));   // int8
types.setTypeParser(1700, (v) => (v === null ? null : Number(v))); // numeric
// Datas (sem hora) ficam como texto 'AAAA-MM-DD', sem conversão de fuso.
types.setTypeParser(1082, (v) => v);

if (!process.env.DATABASE_URL) {
  throw new Error('Defina DATABASE_URL (veja .env.example).');
}

// Supabase exige SSL. Para um Postgres local sem SSL, use DATABASE_SSL=false.
const ssl = process.env.DATABASE_SSL === 'false'
  ? false
  : process.env.DATABASE_CA_CERT
    ? { ca: process.env.DATABASE_CA_CERT }
    : { rejectUnauthorized: false };

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl,
  max: Number(process.env.DATABASE_POOL_MAX) || 5,
});

pool.on('error', (erro) => console.error('Erro inesperado no pool do Postgres:', erro));

// Atalho: devolve só as linhas.
async function query(sql, params = []) {
  const resultado = await pool.query(sql, params);
  return resultado.rows;
}

// Executa `fn(cliente)` dentro de uma transação. Qualquer erro desfaz tudo.
async function transacao(fn) {
  const cliente = await pool.connect();
  try {
    await cliente.query('BEGIN');
    const retorno = await fn(cliente);
    await cliente.query('COMMIT');
    return retorno;
  } catch (erro) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw erro;
  } finally {
    cliente.release();
  }
}

// Código de erro do Postgres para violação de UNIQUE.
const ERRO_DUPLICADO = '23505';

module.exports = { pool, query, transacao, ERRO_DUPLICADO };
