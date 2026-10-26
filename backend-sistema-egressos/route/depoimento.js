const express = require('express');
const router = express.Router();
const db = require('../db');
const limiteEnvio = require('../middlewares/limiteEnvio');

router.use(express.json());

// pendentes e validação (mesmas rotas para alunos, egresso e depoimentos)
['alunos', 'egresso', 'depoimentos'].forEach((tabela) => {
  router.get(`/${tabela}/pendentes`, (req, res) => {
    db.query(`SELECT * FROM ${tabela} WHERE validacao = 'pendente'`, (erro, resultado) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao buscar pendentes' });
      res.status(200).json(resultado);
    });
  });

  router.patch(`/${tabela}/:id/validacao`, (req, res) => {
    const { validacao } = req.body;
    if (!['aprovado', 'rejeitado'].includes(validacao)) {
      return res.status(400).json({ erro: 'Use "aprovado" ou "rejeitado".' });
    }
    db.query(`UPDATE ${tabela} SET validacao = ? WHERE id = ?`, [validacao, req.params.id], (erro, r) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao validar' });
      if (r.affectedRows === 0) return res.status(404).json({ erro: 'Registro não encontrado' });
      res.status(200).json({ mensagem: `Registro ${validacao}.` });
    });
  });
});



router.post('/depoimento', limiteEnvio, (req, res) => {
  const { tipo, texto } = req.body;

  const tipoNormalizado = (tipo || '').toString().trim().toLowerCase();
  if (!['egresso', 'aluno'].includes(tipoNormalizado)) {
    return res.status(400).json({ erro: 'Tipo deve ser "egresso" ou "aluno".' });
  }
  if (!texto || !texto.trim()) {
    return res.status(400).json({ erro: 'O depoimento não pode estar vazio.' });
  }

  db.query(
    'INSERT INTO depoimentos (tipo, texto) VALUES (?, ?)',
    [tipoNormalizado, texto.trim().slice(0, 1000)],
    (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        return res.status(500).json({ erro: 'Erro ao cadastrar depoimento', detalhe: erro.sqlMessage });
      }
      res.status(201).json({ mensagem: 'Depoimento cadastrado!', id: resultado.insertId });
    }
  );
});

router.get('/depoimentos', (req, res) => {
  db.query(
    "SELECT id, tipo, texto FROM depoimentos WHERE validacao = 'aprovado' ORDER BY id DESC",
    (erro, resultado) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao buscar depoimentos' });
      res.status(200).json(resultado);
    }
  );
});


module.exports = router;