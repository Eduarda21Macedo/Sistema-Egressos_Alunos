const mysql = require('mysql2');

const db = mysql.createPool({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: '123456',
  database: 'sistema_egresso',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

db.getConnection((erro, conexao) => {
  if (erro) {
    console.error('Erro ao conectar ao banco:', erro);
    return;
  }

  console.log('Conectado ao DB!');

  conexao.release();
});

module.exports = db;