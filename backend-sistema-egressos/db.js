const mysql = require('mysql2');

const db = mysql.createConnection({
  host: 'localhost',
  port: '3306',
  user: 'root',
  password: 'minhasenha',
  database: 'sistema_egresso_aluno',
});


db.connect((erro) => {
  if (erro) {
    console.log('Erro ao conectar:', erro);
  } else {
    console.log('Conectado ao DB!');
  }
});

module.exports = db;