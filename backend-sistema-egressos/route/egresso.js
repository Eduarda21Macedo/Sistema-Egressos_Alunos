const express = require('express');
const db = require('../db');
const limiteEnvio = require('../middlewares/limiteEnvio');
const upload = require('../middlewares/upload');
const xlsx = require('xlsx');
const route = express.Router();


route.use(express.json());

route.post('/egresso', limiteEnvio, (req, res) => {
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

route.get('/egresso', (req, res) => {
  db.query("SELECT * FROM egresso WHERE validacao = 'aprovado'", (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar egresso' });
    } else {
      res.status(200).json(resultado);
    }
  });

});






module.exports = route;