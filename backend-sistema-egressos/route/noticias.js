const express = require('express');
const db = require('../db');
const auth = require('../middlewares/auth');
const route = express.Router();



route.get('/noticias', (req, res) => {
  db.query('SELECT * FROM noticias ORDER BY criado_em DESC', (erro, resultado) => {
    if (erro) return res.status(500).json({ erro: 'Erro ao buscar notícias' });
    res.status(200).json(resultado);
  });
});

// cadastrar notícia
route.post('/noticias', auth, (req, res) => {
  const { titulo, texto } = req.body;
  if (!titulo?.trim() || !texto?.trim()) {
    return res.status(400).json({ erro: 'Título e texto são obrigatórios.' });
  }
  db.query('INSERT INTO noticias (titulo, texto) VALUES (?, ?)', [titulo.trim(), texto.trim()], (erro, r) => {
    if (erro) return res.status(500).json({ erro: 'Erro ao cadastrar notícia' });
    res.status(201).json({ mensagem: 'Notícia cadastrada!', id: r.insertId });
  });
});

module.exports = route;