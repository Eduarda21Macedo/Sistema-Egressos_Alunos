const express = require('express');
const db = require('../db');
const auth = require('../middlewares/auth');
const { podePostar } = require('../middlewares/permissao');
const route = express.Router();

// A coluna `tipo` é VARCHAR livre; aqui fica a lista aceita.
// Se mudar, mude também TIPOS em front/src/componentes/noticias.jsx.
const TIPOS_NOTICIA = ['noticia', 'evento', 'aviso'];
const TAMANHO_MAXIMO = 5000;

// Público.
route.get('/noticias', async (req, res) => {
  try {
    const linhas = await db.query(
      `SELECT n.id, n.tipo, n.texto, n.criado_em, u.nome AS autor
         FROM noticias n
         JOIN usuario u ON u.id = n.autor_id
        ORDER BY n.criado_em DESC, n.id DESC
        LIMIT 200`
    );
    res.status(200).json(linhas);
  } catch (erro) {
    console.error('Erro ao buscar notícias:', erro);
    res.status(500).json({ erro: 'Erro ao buscar notícias' });
  }
});

// Coordenador ou aluno/egresso já validado. O autor é quem está logado.
route.post('/noticias', auth.usuario, podePostar, async (req, res) => {
  const { tipo, texto } = req.body;
  const tipoNormalizado = typeof tipo === 'string' ? tipo.trim().toLowerCase() : '';

  if (!TIPOS_NOTICIA.includes(tipoNormalizado)) {
    return res.status(400).json({ erro: `Tipo deve ser um destes: ${TIPOS_NOTICIA.join(', ')}.` });
  }
  if (typeof texto !== 'string' || !texto.trim()) {
    return res.status(400).json({ erro: 'O texto da notícia é obrigatório.' });
  }
  if (texto.trim().length > TAMANHO_MAXIMO) {
    return res.status(400).json({ erro: `O texto pode ter no máximo ${TAMANHO_MAXIMO} caracteres.` });
  }

  try {
    const [r] = await db.query(
      'INSERT INTO noticias (autor_id, texto, tipo) VALUES ($1, $2, $3) RETURNING id',
      [req.usuario.id, texto.trim(), tipoNormalizado]
    );
    res.status(201).json({ mensagem: 'Notícia cadastrada!', id: r.id });
  } catch (erro) {
    console.error('Erro ao cadastrar notícia:', erro);
    res.status(500).json({ erro: 'Erro ao cadastrar notícia' });
  }
});

module.exports = route;
