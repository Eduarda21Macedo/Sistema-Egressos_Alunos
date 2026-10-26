const express = require('express');
const route = express.Router();
const db = require('../db');
const jwt = require('jsonwebtoken');
const verificarToken = require('../middlewares/auth');
const { SEGREDO_JWT } = verificarToken;
let bcrypt;
try { bcrypt = require('bcrypt'); } catch (e) { bcrypt = require('bcryptjs'); }

route.get('/coordenador', verificarToken, (req, res) => {
  db.query('SELECT id, nome, email FROM coordenador', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar coordenadores.' });
    } else {
      res.status(200).json(resultado);
    }
  });
});

route.post('/coordenador/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body;

  try {
    const senhaHash = await bcrypt.hash(senha, 10);

    db.query(
      'INSERT INTO coordenador (nome, email, senha) VALUES (?, ?, ?)',
      [nome, email, senhaHash],
      (erro, resultado) => {
        if (erro) {
          console.log('ERRO:', erro);
          if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ erro: 'Esse email já está cadastrado.' });
          }
          return res.status(500).json({ erro: 'Erro ao cadastrar coordenador.' });
        }
        console.log('SUCESSO:', resultado);
        res.status(201).json({ mensagem: 'Coordenador cadastrado com sucesso!', id: resultado.insertId });
      }
    );
  } catch (erro) {
    console.log('ERRO ao gerar hash:', erro);
    res.status(500).json({ erro: 'Erro ao processar senha.' });
  }
});

route.post('/coordenador/login', (req, res) => {
  const { email, senha } = req.body;

  db.query('SELECT * FROM coordenador WHERE email = ?', [email], async (erro, resultados) => {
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
      { id: coordenador.id, email: coordenador.email },
      SEGREDO_JWT,
      { expiresIn: '8h' }
    );

    res.status(200).json({ mensagem: 'Login realizado com sucesso!', token, nome: coordenador.nome });
  });
});

module.exports = route;