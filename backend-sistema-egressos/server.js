const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());

app.listen(3001, () => {
  console.log('Servidor rodando: 3001');
});

const db = mysql.createConnection({
  host: 'localhost',
  port: '3306',
  user: 'root',
  password: '123456',
  database: 'sistema_egresso_aluno',
});

db.connect((erro) => {
  if (erro) {
    console.log('Erro ao conectar:', erro);
  } else {
    console.log('Conectado ao DB!');
  }
});


app.post('/alunos', (req, res) => {
  const { nome, matricula, status, dataIngresso, dataConclusao ,periodo_ingresso} = req.body;
  const dataConclusaoFinal = dataConclusao === '' ? null : dataConclusao;
  console.log('Rota /alunos foi chamada!');
  console.log(req.body);

  db.query(
    'INSERT INTO alunos (nome, matricula, status, dataIngresso, dataConclusao, periodo_ingresso) VALUES (?, ?, ?, ?, ?, ?)',
    [nome, matricula, status, dataIngresso, dataConclusaoFinal,periodo_ingresso],
    (erro, resultado) => {
      if (erro) {
        console.log(erro);
        res.status(500).json({ erro: 'Erro ao cadastrar aluno' });
      } else {
        res.status(200).json({ mensagem: 'Aluno cadastrado com sucesso!', id: resultado.insertId });
      }
    }
  );
});
app.get('/alunos', (req, res) => {
  db.query('SELECT * FROM alunos', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar alunos' });
    } else {
      res.status(200).json(resultado);
    }
  });

});

app.get('/historico', (req, res) => {
  db.query('SELECT * FROM historico_academico', (erro, resultado) => {
    console.log('Rota /historico foi chamada!',req.body);
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar histórico acadêmico' });
    } else {
      res.status(200).json(resultado);
    }
  });
});



app.post('/historico',(req,res)=>{const { aluno_id, periodo, trancou, disciplinas_reprovadas} = req.body;
console.log('Rota /historico foi chamada!', req.body);
db.query  ('INSERT INTO historico_academico (aluno_id, periodo, trancou, disciplinas_reprovadas)VALUES (?,?,?,?)' ,
[aluno_id, periodo, trancou, JSON.stringify(disciplinas_reprovadas)],(erro,resultado)=>{

if (erro) {
      console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao mostrar histórico acadêmico' });
      } else {
      console.log('SUCESSO:', resultado);

        res.status(200).json({ mensagem: 'Histórico acadêmico cadastrado com sucesso!', id: resultado.insertId });
      }
    }
  );
});




