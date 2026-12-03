const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const limiteLogin = require('../middlewares/limiteLogin');
const { SEGREDO_JWT } = require('../middlewares/auth');

const router = express.Router();

router.post('/login', limiteLogin, async (req, res) => {
  const { email, senha } = req.body;

  if (
    typeof email !== 'string' ||
    !email.trim() ||
    typeof senha !== 'string' ||
    !senha
  ) {
    return res.status(400).json({
      erro: 'Informe email e senha.'
    });
  }

  try {
    const linhas = await db.query(
      `SELECT
          u.id,
          u.nome,
          u.senha,
          c.id AS coordenador_id,
          a.id AS aluno_id,
          a.validacao
       FROM usuario u
       LEFT JOIN coordenador c
          ON c.usuario_id = u.id
       LEFT JOIN aluno a
          ON a.usuario_id = u.id
       WHERE lower(u.email) = lower($1)`,
      [email.trim()]
    );

    const usuario = linhas[0];

    if (!usuario) {
      return res.status(401).json({
        erro: 'Email ou senha incorretos.'
      });
    }

    const senhaCorreta = await bcrypt.compare(
      senha,
      usuario.senha
    );

    if (!senhaCorreta) {
      return res.status(401).json({
        erro: 'Email ou senha incorretos.'
      });
    }

    let papel;

    if (usuario.coordenador_id) {
      papel = 'coordenador';
    } else if (usuario.aluno_id) {
      papel = 'aluno';
    } else {
      return res.status(403).json({
        erro: 'Este usuário não possui um perfil de acesso válido.'
      });
    }

    if (
      papel === 'aluno' &&
      usuario.validacao === 'INVALIDO'
    ) {
      return res.status(403).json({
        erro: 'Seu cadastro foi invalidado. Procure a coordenação.'
      });
    }
    
    const token = jwt.sign(
      {
        id: usuario.id,
        papel
      },
      SEGREDO_JWT,
      {
        expiresIn: '8h'
      }
    );

    return res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      token,
      nome: usuario.nome,
      papel,
      validacao: usuario.validacao || null
    });

  } catch (erro) {
    console.error('Erro no login:', erro);

    return res.status(500).json({
      erro: 'Erro ao fazer login.'
    });
  }
});

module.exports = router;