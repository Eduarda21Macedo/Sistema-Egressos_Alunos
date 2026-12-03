const express = require('express');
const db = require('../db');
const auth = require('../middlewares/auth'); // só coordenador logado
const upload = require('../middlewares/upload');
const { importar } = require('../services/importacaoInstitucional');
const { limparCacheIndicadores } = require('./indicadores');

const route = express.Router();

let importando = false; // evita dois uploads simultâneos mexendo nas mesmas tabelas

const receberArquivos = (req, res, next) => {
  upload.array('arquivos', 3)(req, res, (erro) => {
    if (erro) {
      const msg = erro.code === 'LIMIT_FILE_SIZE' ? 'Arquivo maior que 50 MB.' : 'Erro ao receber os arquivos.';
      return res.status(400).json({ erro: msg });
    }
    next();
  });
};

// Importa discente.csv, discentes_por_situacao_e_periodo.csv e matricula_componente_discente.csv
// (1 a 3 arquivos, em qualquer ordem). Campo do formulário: "arquivos".
// Campo opcional "substituir=true": apaga o que já existia de situação/matrícula antes de gravar.
route.post('/importacoes/institucional', auth, receberArquivos, async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ erro: 'Nenhum arquivo enviado.' });
  }
  if (importando) {
    return res.status(409).json({ erro: 'Já existe uma importação em andamento. Aguarde terminar.' });
  }

  importando = true;
  try {
    const relatorio = await importar(db, req.files, {
      usuarioId: req.usuario.id,
      substituir: req.body.substituir === 'true',
    });
    limparCacheIndicadores();
    res.status(200).json({ mensagem: 'Importação concluída.', arquivos: relatorio });
  } catch (erro) {
    if (erro.status) return res.status(erro.status).json({ erro: erro.message });
    console.error('Erro na importação institucional:', erro);
    res.status(500).json({ erro: 'Erro ao importar. Nada foi gravado.' });
  } finally {
    importando = false;
  }
});

// Últimas importações (log)
route.get('/importacoes/institucional', auth, async (req, res) => {
  try {
    const linhas = await db.query(
    `SELECT i.id, i.arquivo, i.tipo, i.linhas_lidas, i.linhas_inseridas, i.linhas_ignoradas, i.criado_em, u.nome AS criado_por
       FROM inst_importacao i
       LEFT JOIN usuario u ON u.id = i.criado_por
      ORDER BY i.id DESC
      LIMIT 20`
    );
    res.status(200).json(linhas);
  } catch (erro) {
    console.error('Erro ao buscar importações:', erro);
    res.status(500).json({ erro: 'Erro ao buscar histórico de importações.' });
  }
});

module.exports = route;
