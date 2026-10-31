const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const limiteLogin = require('../middlewares/limiteLogin');
const { SEGREDO_JWT } = require('../middlewares/auth');

const router = express.Router();

// Login único para aluno, egresso e coordenador (tabela usuario).
router.post('/login', limiteLogin, async (req, res) => {
  const { email, senha } = req.body;

  if (typeof email !== 'string' || !email.trim() || typeof senha !== 'string' || !senha) {
    return res.status(400).json({ erro: 'Informe email e senha.' });
  }

  try {
    const [linhas] = await db.promise().execute(
      `SELECT u.id, u.nome, u.senha,
              c.id AS coordenador_id,
              a.id AS aluno_id,
              a.validacao
         FROM usuario u
         LEFT JOIN coordenador c ON c.usuario_id = u.id
         LEFT JOIN aluno a       ON a.usuario_id = u.id
        WHERE u.email = ?`,
      [email.trim()]
    );

    const usuario = linhas[0];
    const senhaCorreta = usuario ? await bcrypt.compare(senha, usuario.senha) : false;

    if (!senhaCorreta) {
      return res.status(401).json({ erro: 'Email ou senha incorretos.' });
    }

    const papel = usuario.coordenador_id ? 'coordenador' : usuario.aluno_id ? 'aluno' : null;

    if (!papel) {
      return res.status(403).json({ erro: 'Este usuário não é aluno nem coordenador.' });
    }

    if (papel === 'aluno' && usuario.validacao === 'INVALIDO') {
      return res.status(403).json({ erro: 'Seu cadastro foi invalidado. Procure a coordenação.' });
    }

    // O token só diz QUEM é (id = usuario.id) e o papel. Se já está validado ou não
    // é consultado no banco a cada ação (middlewares/permissao.js).
    const token = jwt.sign({ id: usuario.id, papel }, SEGREDO_JWT, { expiresIn: '8h' });

    res.status(200).json({
      mensagem: 'Login realizado com sucesso!',
      token,
      nome: usuario.nome,
      papel,
      validacao: usuario.validacao || null,
    });
  } catch (erro) {
    console.error('Erro no login:', erro);
    res.status(500).json({ erro: 'Erro ao fazer login.' });
  }
});

module.exports = router;
