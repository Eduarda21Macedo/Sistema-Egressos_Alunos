const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const verificarToken = require('../middlewares/auth'); // só coordenador

const route = express.Router();

// O login do coordenador é o mesmo de todos: POST /login.

route.get('/coordenador', verificarToken, async (req, res) => {
  try {
    const linhas = await db.query(
      `SELECT c.id, u.nome, u.email
         FROM coordenador c
         JOIN usuario u ON u.id = c.usuario_id
        ORDER BY u.nome`
    );
    res.status(200).json(linhas);
  } catch (erro) {
    console.error('Erro ao buscar coordenadores:', erro);
    res.status(500).json({ erro: 'Erro ao buscar coordenadores.' });
  }
});

// Só um coordenador já logado cria outro (o primeiro: scripts/criarCoordenador.js).
// Coordenador = usuario + linha em coordenador (que guarda o cpf).
route.post('/coordenador/cadastro', verificarToken, async (req, res) => {
  const { nome, email, senha, matricula, cpf } = req.body;

  if ([nome, email, senha, matricula, cpf].some((v) => typeof v !== 'string' || !v.trim())) {
    return res.status(400).json({ erro: 'Nome, email, senha, matrícula e CPF são obrigatórios.' });
  }
  if (senha.length < 8) {
    return res.status(400).json({ erro: 'A senha deve ter pelo menos 8 caracteres.' });
  }
  if (Buffer.byteLength(senha, 'utf8') > 72) {
    return res.status(400).json({ erro: 'A senha pode ter no máximo 72 caracteres.' });
  }
  if (matricula.trim().length > 10) {
    return res.status(400).json({ erro: 'A matrícula deve ter no máximo 10 caracteres.' });
  }
  if (cpf.trim().length > 14) {
    return res.status(400).json({ erro: 'CPF inválido.' });
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 10);
    const id = await db.transacao(async (cliente) => {
      const { rows: [usuario] } = await cliente.query(
        'INSERT INTO usuario (nome, email, senha, matricula) VALUES ($1, $2, $3, $4) RETURNING id',
        [nome.trim(), email.trim().toLowerCase(), senhaHash, matricula.trim()]
      );
      const { rows: [coordenador] } = await cliente.query(
        'INSERT INTO coordenador (usuario_id, cpf) VALUES ($1, $2) RETURNING id',
        [usuario.id, cpf.trim()]
      );
      return coordenador.id;
    });
    res.status(201).json({ mensagem: 'Coordenador cadastrado com sucesso!', id });
  } catch (erro) {
    if (erro.code === db.ERRO_DUPLICADO) {
      return res.status(409).json({ erro: 'Email, matrícula ou CPF já cadastrado.' });
    }
    console.error('Erro ao cadastrar coordenador:', erro);
    res.status(500).json({ erro: 'Erro ao cadastrar coordenador.' });
  }
});

module.exports = route;
