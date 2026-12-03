const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middlewares/auth');
const { alunoValidado } = require('../middlewares/permissao');

const TAMANHO_MAXIMO = 1000;

// Enviar depoimento: precisa estar logado e já validado pela coordenação.
// O aluno_id vem do token (via banco) e o tipo é deduzido: egresso ou aluno.
// Publica direto, sem aprovação por depoimento.
router.post('/depoimento', auth.usuario, alunoValidado, async (req, res) => {
  const { texto } = req.body;

  if (typeof texto !== 'string' || !texto.trim()) {
    return res.status(400).json({ erro: 'O depoimento não pode estar vazio.' });
  }
  if (texto.trim().length > TAMANHO_MAXIMO) {
    return res.status(400).json({ erro: `O depoimento pode ter no máximo ${TAMANHO_MAXIMO} caracteres.` });
  }

  const tipo = req.perfil.ehEgresso ? 'egresso' : 'aluno';

  try {
    const [resultado] = await db.query(
      'INSERT INTO depoimento (aluno_id, texto, tipo) VALUES ($1, $2, $3) RETURNING id',
      [req.perfil.alunoId, texto.trim(), tipo]
    );
    res.status(201).json({ mensagem: 'Depoimento publicado!', id: resultado.id, tipo });
  } catch (erro) {
    console.error('Erro ao cadastrar depoimento:', erro);
    res.status(500).json({ erro: 'Erro ao cadastrar depoimento.' });
  }
});

// Mural público (não expõe o autor).
router.get('/depoimentos', async (req, res) => {
  try {
    const linhas = await db.query(
      'SELECT id, tipo, texto, criado_em FROM depoimento ORDER BY id DESC LIMIT 200'
    );
    res.status(200).json(linhas);
  } catch (erro) {
    console.error('Erro ao buscar depoimentos:', erro);
    res.status(500).json({ erro: 'Erro ao buscar depoimentos' });
  }
});

module.exports = router;
