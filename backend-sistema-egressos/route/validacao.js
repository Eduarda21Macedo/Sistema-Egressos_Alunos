const express = require('express');
const db = require('../db');
const auth = require('../middlewares/auth'); // só coordenador

const router = express.Router();

// A validação vive em aluno.validacao (egresso é um aluno com linha em `egresso`).
// Por isso as duas abas do front usam o id do ALUNO.
// Os aliases mantêm os nomes que o validar.jsx já espera.
const SELECT_PENDENTES = `
  SELECT a.id, u.nome, u.matricula, a.status, a.periodo_ingresso,
         a.data_ingresso AS "dataIngresso",
         e.data_conclusao AS "dataConclusao",
         a.informacao_complementar,
         e.cargo_atual, e.modalidade, e.nivel_cargo, e.localizacao
    FROM aluno a
    JOIN usuario u    ON u.id = a.usuario_id
    LEFT JOIN egresso e ON e.aluno_id = a.id
   WHERE a.validacao = 'DEPENDENTE'`;

async function listar(res, filtro) {
  try {
    const linhas = await db.query(`${SELECT_PENDENTES} ${filtro} ORDER BY a.criado_em ASC, a.id ASC`);
    res.status(200).json(linhas);
  } catch (erro) {
    console.error('Erro ao buscar pendentes:', erro);
    res.status(500).json({ erro: 'Erro ao buscar pendentes' });
  }
}

async function validar(req, res) {
  const { validacao } = req.body;
  const novoValor = { aprovado: 'VALIDADO', rejeitado: 'INVALIDO' }[validacao];
  const id = Number(req.params.id);

  if (!novoValor) {
    return res.status(400).json({ erro: 'Use "aprovado" ou "rejeitado".' });
  }
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ erro: 'Id inválido.' });
  }

  try {
    const r = await db.pool.query('UPDATE aluno SET validacao = $1 WHERE id = $2', [novoValor, id]);
    if (r.rowCount === 0) {
      return res.status(404).json({ erro: 'Registro não encontrado' });
    }
    res.status(200).json({ mensagem: `Registro ${validacao}.` });
  } catch (erro) {
    console.error('Erro ao validar:', erro);
    res.status(500).json({ erro: 'Erro ao validar' });
  }
}

router.get('/alunos/pendentes', auth, (req, res) => listar(res, 'AND e.id IS NULL'));
router.get('/egresso/pendentes', auth, (req, res) => listar(res, 'AND e.id IS NOT NULL'));
router.patch('/alunos/:id/validacao', auth, validar);
router.patch('/egresso/:id/validacao', auth, validar);

module.exports = router;
