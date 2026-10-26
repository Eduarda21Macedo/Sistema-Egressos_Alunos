
const express = require('express');
const route = express.Router();
const db = require('../db');


route.get('/dadosinstitucional', (req, res) => {
  db.query('SELECT * FROM dadosinstitucional', (erro, resultado) => {
    console.log('Rota /dados foi chamada!',req.body);
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar dados institucional' });
    } else {
      res.status(200).json(resultado);
    }
  });
});


route.get('/historico', (req, res) => {
  db.query('SELECT * FROM historico_academico', (erro, resultado) => {
    console.log('Rota /historico foi chamada!',req.body);
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar histórico acadêmico' });
    } else {
      res.status(200).json(resultado);
    }
  });
});

route.post('/historico', (req, res) => {
  const { aluno_id, periodo, trancou, disciplinas_reprovadas } = req.body;

  db.query(
    "SELECT id FROM alunos WHERE id = ? AND validacao = 'pendente'",
    [aluno_id],
    (erro, r) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao verificar aluno' });
      if (r.length === 0) return res.status(403).json({ erro: 'Aluno não encontrado ou já validado.' });

      db.query(
        'INSERT INTO historico_academico (aluno_id, periodo, trancou, disciplinas_reprovadas) VALUES (?,?,?,?)',
        [aluno_id, periodo, trancou, JSON.stringify(disciplinas_reprovadas)],
        (erro2, resultado) => {
          if (erro2) return res.status(500).json({ erro: 'Erro ao cadastrar histórico acadêmico' });
          res.status(200).json({ mensagem: 'Histórico acadêmico cadastrado com sucesso!', id: resultado.insertId });
        }
      );
    }
  );
});

module.exports = route;