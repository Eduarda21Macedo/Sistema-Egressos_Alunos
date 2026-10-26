const express = require('express');
const db = require('../db');
const limiteEnvio = require('../middlewares/limiteEnvio');
const upload = require('../middlewares/upload');
const auth = require('../middlewares/auth');
const route = express.Router();


console.log('limiteEnvio:', typeof limiteEnvio);
console.log('auth:', typeof auth);
console.log('upload:', typeof upload);

route.use(express.json());


route.get('/alunos', (req, res) => {
  db.query("SELECT * FROM alunos WHERE validacao = 'aprovado'", (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar alunos' });
    } else {
      res.status(200).json(resultado);
    }
  });

});


route.post('/alunos', limiteEnvio, (req, res) => {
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



route.get('/situacaodiscente', (req, res) => {
  db.query('SELECT * FROM situacaodiscente', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar situação discente' });
    } else {
      res.status(200).json(resultado);
    }
  });
});


module.exports = route;