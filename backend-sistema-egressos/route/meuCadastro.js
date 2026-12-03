const express = require('express');
const db = require('../db');
const auth = require('../middlewares/auth');
const rateLimit = require('express-rate-limit');
const {
  EMAIL_VALIDO,
  ErroCadastro,
  validarDadosProfissionais,
  validarInformacaoComplementar,
} = require('../utils/validacoesCadastro');

const route = express.Router();

// Limite próprio (o do cadastro é mais apertado): quem está logado pode salvar
// várias vezes seguidas sem travar o formulário de cadastro de outras pessoas.
const limiteAtualizacao = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { erro: 'Muitas atualizações seguidas. Tente novamente em alguns minutos.' },
});

// O aluno/egresso logado vê e atualiza o próprio cadastro.
// Dados acadêmicos (matrícula, ingresso, status, conclusão) vêm da coordenação
// e ficam só para leitura. Cada atualização grava em cadastro_atualizacao o que
// mudou (de → para) e marca aluno.atualizado_em.

async function lerCadastro(executor, usuarioId) {
  const { rows: [l] } = await executor.query(
    `SELECT u.nome, u.email, u.matricula,
            a.id AS aluno_id, a.sexo, a.ano_ingresso, a.periodo_ingresso, a.data_ingresso,
            a.status, a.validacao, a.informacao_complementar, a.atualizado_em,
            e.id AS egresso_id, e.data_conclusao, e.status_empregabilidade, e.localizacao,
            e.cargo_alinhado_area, e.modalidade, e.cargo_atual, e.nivel_cargo
       FROM usuario u
       JOIN aluno a ON a.usuario_id = u.id
       LEFT JOIN egresso e ON e.aluno_id = a.id
      WHERE u.id = $1`,
    [usuarioId]
  );
  return l || null;
}

function paraResposta(l) {
  return {
    tipoCadastro: l.egresso_id ? 'egresso' : 'aluno',
    nome: l.nome,
    email: l.email,
    matricula: l.matricula,
    sexo: l.sexo,
    anoIngresso: l.ano_ingresso,
    periodoIngresso: l.periodo_ingresso,
    dataIngresso: l.data_ingresso,
    status: l.status,
    validacao: l.validacao,
    informacaoComplementar: l.informacao_complementar,
    atualizadoEm: l.atualizado_em,
    egresso: l.egresso_id
      ? {
          dataConclusao: l.data_conclusao,
          statusEmpregabilidade: l.status_empregabilidade ? 1 : 0,
          localizacao: l.localizacao,
          cargoAlinhadoArea: l.cargo_alinhado_area === null ? 'Não' : l.cargo_alinhado_area ? 'Sim' : 'Não',
          modalidade: l.modalidade,
          cargoAtual: l.cargo_atual,
          nivelCargo: l.nivel_cargo,
        }
      : null,
  };
}

route.get('/meu-cadastro', auth.usuario, async (req, res) => {
  try {
    const l = await lerCadastro(db.pool, req.usuario.id);
    if (!l) return res.status(404).json({ erro: 'Cadastro de aluno/egresso não encontrado.' });
    res.status(200).json(paraResposta(l));
  } catch (erro) {
    console.error('Erro ao buscar cadastro:', erro);
    res.status(500).json({ erro: 'Erro ao buscar cadastro.' });
  }
});

route.put('/meu-cadastro', auth.usuario, limiteAtualizacao, async (req, res) => {
  const { nome, email, sexo, informacaoComplementar, egresso } = req.body || {};

  try {
    if (typeof nome !== 'string' || !nome.trim() || typeof email !== 'string' || !EMAIL_VALIDO.test(email.trim())) {
      throw new ErroCadastro('Informe nome e email válidos.');
    }
    if (sexo !== undefined && sexo !== null && typeof sexo !== 'string') {
      throw new ErroCadastro('Sexo inválido.');
    }

    const novo = {
      nome: nome.trim().slice(0, 255),
      email: email.trim().toLowerCase(),
      sexo: typeof sexo === 'string' && sexo.trim() ? sexo.trim().slice(0, 20) : null,
      informacao_complementar: validarInformacaoComplementar(informacaoComplementar),
    };

    const resultado = await db.transacao(async (cliente) => {
      const atual = await lerCadastro(cliente, req.usuario.id);
      if (!atual) return null;

      // egresso também pode atualizar a situação profissional
      if (atual.egresso_id) {
        const p = validarDadosProfissionais(egresso);
        Object.assign(novo, {
          status_empregabilidade: p.empregado,
          localizacao: p.localizacao,
          cargo_alinhado_area: p.cargoAlinhado,
          modalidade: p.modalidade,
          cargo_atual: p.cargoAtual,
          nivel_cargo: p.nivelCargo,
        });
      }

      const alteracoes = {};
      for (const [campo, valor] of Object.entries(novo)) {
        if (atual[campo] !== valor) alteracoes[campo] = { de: atual[campo], para: valor };
      }
      if (Object.keys(alteracoes).length === 0) return { atual, alterados: [] };

      await cliente.query('UPDATE usuario SET nome = $1, email = $2 WHERE id = $3',
        [novo.nome, novo.email, req.usuario.id]);
      await cliente.query(
        `UPDATE aluno SET sexo = $1, informacao_complementar = $2, atualizado_em = now() WHERE id = $3`,
        [novo.sexo, novo.informacao_complementar, atual.aluno_id]
      );
      if (atual.egresso_id) {
        await cliente.query(
          `UPDATE egresso
              SET status_empregabilidade = $1, localizacao = $2, cargo_alinhado_area = $3,
                  modalidade = $4, cargo_atual = $5, nivel_cargo = $6
            WHERE id = $7`,
          [novo.status_empregabilidade, novo.localizacao, novo.cargo_alinhado_area,
           novo.modalidade, novo.cargo_atual, novo.nivel_cargo, atual.egresso_id]
        );
      }
      await cliente.query(
        'INSERT INTO cadastro_atualizacao (usuario_id, alteracoes) VALUES ($1, $2)',
        [req.usuario.id, JSON.stringify(alteracoes)]
      );

      return { atual: await lerCadastro(cliente, req.usuario.id), alterados: Object.keys(alteracoes) };
    });

    if (!resultado) return res.status(404).json({ erro: 'Cadastro de aluno/egresso não encontrado.' });
    res.status(200).json({
      mensagem: resultado.alterados.length ? 'Cadastro atualizado com sucesso!' : 'Nenhuma alteração para salvar.',
      alterados: resultado.alterados,
      cadastro: paraResposta(resultado.atual),
    });
  } catch (erro) {
    if (erro instanceof ErroCadastro) return res.status(400).json({ erro: erro.message });
    if (erro.code === db.ERRO_DUPLICADO) return res.status(409).json({ erro: 'Este email já está em uso.' });
    if (erro.code === '23514') return res.status(400).json({ erro: 'Dados inválidos.' });
    console.error('Erro ao atualizar cadastro:', erro);
    res.status(500).json({ erro: 'Erro ao atualizar cadastro.' });
  }
});

module.exports = route;
