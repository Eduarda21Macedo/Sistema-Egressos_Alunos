const express = require('express');
const route = express.Router();
const db = require('../db');
const jwt = require('jsonwebtoken');
const verificarToken = require('../middlewares/auth');
const { SEGREDO_JWT } = verificarToken;
let bcrypt;
try { bcrypt = require('bcrypt'); } catch (e) { bcrypt = require('bcryptjs'); }

route.get('/coordenador', verificarToken, (req, res) => {
  db.query(
    `SELECT c.id, u.nome, u.email
       FROM coordenador c
       JOIN usuario u ON u.id = c.usuario_id`,
    (erro, resultado) => {
      if (erro) {
        res.status(500).json({ erro: 'Erro ao buscar coordenadores.' });
      } else {
        res.status(200).json(resultado);
      }
    }
  );
});

// Só um coordenador já logado cria outro (o primeiro: scripts/criarCoordenador.js).
// Coordenador = usuario + linha em coordenador (que guarda o cpf).
route.post('/coordenador/cadastro', verificarToken, async (req, res) => {
  const { nome, email, senha, matricula, cpf } = req.body;

  if (
    [nome, email, senha, matricula, cpf].some((v) => typeof v !== 'string' || !v.trim())
  ) {
    return res.status(400).json({ erro: 'Nome, email, senha, matrícula e CPF são obrigatórios.' });
  }
  if (matricula.trim().length > 10) {
    return res.status(400).json({ erro: 'A matrícula deve ter no máximo 10 caracteres.' });
  }

  const conexao = await db.promise().getConnection();
  try {
    await conexao.beginTransaction();
    const senhaHash = await bcrypt.hash(senha, 10);

    const [usuario] = await conexao.execute(
      'INSERT INTO usuario (nome, email, senha, matricula) VALUES (?, ?, ?, ?)',
      [nome.trim(), email.trim(), senhaHash, matricula.trim()]
    );
    const [coordenador] = await conexao.execute(
      'INSERT INTO coordenador (usuario_id, cpf) VALUES (?, ?)',
      [usuario.insertId, cpf.trim()]
    );

    await conexao.commit();
    res.status(201).json({ mensagem: 'Coordenador cadastrado com sucesso!', id: coordenador.insertId });
  } catch (erro) {
    await conexao.rollback();
    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ erro: 'Email, matrícula ou CPF já cadastrado.' });
    }
    console.error('Erro ao cadastrar coordenador:', erro);
    res.status(500).json({ erro: 'Erro ao cadastrar coordenador.' });
  } finally {
    conexao.release();
  }
});

route.post('/coordenador/login', (req, res) => {
  const { email, senha } = req.body;

  // coordenador agora é um usuario com linha na tabela coordenador
  const sql = `
    SELECT u.id, u.nome, u.email, u.senha
      FROM usuario u
      JOIN coordenador c ON c.usuario_id = u.id
     WHERE u.email = ?`;

  db.query(sql, [email], async (erro, resultados) => {
    if (erro) {
      console.log('ERRO:', erro);
      return res.status(500).json({ erro: 'Erro ao buscar coordenador.' });
    }

    if (resultados.length === 0) {
      return res.status(401).json({ erro: 'Email ou senha incorretos.' });
    }

    const coordenador = resultados[0];
    const senhaCorreta = await bcrypt.compare(senha, coordenador.senha);

    if (!senhaCorreta) {
      return res.status(401).json({ erro: 'Email ou senha incorretos.' });
    }

    const token = jwt.sign(
      { id: coordenador.id, email: coordenador.email, papel: 'coordenador' },
      SEGREDO_JWT,
      { expiresIn: '8h' }
    );

    res.status(200).json({ mensagem: 'Login realizado com sucesso!', token, nome: coordenador.nome });
  });
});

module.exports = route;