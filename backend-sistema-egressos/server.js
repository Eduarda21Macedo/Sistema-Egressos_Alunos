require('dotenv').config({ quiet: true });

const app = require('./app');
const { pool } = require('./db');

const PORTA = Number(process.env.PORT) || 3001;

pool
  .query('SELECT 1')
  .then(() => console.log('Conectado ao banco!'))
  .catch((erro) => console.error('Erro ao conectar ao banco:', erro.message));

app.listen(PORTA, () => {
  console.log(`Servidor rodando na porta ${PORTA}`);
});
