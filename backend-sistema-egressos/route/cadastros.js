const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../db');
const limiteEnvio = require('../middlewares/limiteEnvio');

const route = express.Router();

const STATUS_PERMITIDOS = ['ATIVO', 'TRANCADO', 'JUBILADO', 'EVADIDO', 'DESLIGADO', 'CONCLUIDO', 'ABANDONO'];
const MODALIDADES = ['PRESENCIAL', 'REMOTO', 'HIBRIDO'];
const NIVEIS = ['NAOATUA', 'ESTAGIO', 'JUNIOR', 'PLENO', 'SENIOR', 'GERENCIA'];
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATA_VALIDA = /^\d{4}-\d{2}-\d{2}$/;

// Erro de validação: vira 400 com a mensagem para o usuário.
class ErroCadastro extends Error {}

function validarEgresso(egresso, dataIngresso) {
  const {
    dataConclusao,
    statusEmpregabilidade,
    localizacao,
    cargoAlinhadoArea,
    modalidade,
    cargoAtual,
    nivelCargo,
  } = egresso || {};

  if (!DATA_VALIDA.test(dataConclusao || '')) {
    throw new ErroCadastro('A data de conclusão é obrigatória para egressos.');
  }
  if (dataConclusao < dataIngresso) {
    throw new ErroCadastro('A conclusão não pode ser anterior ao ingresso no curso.');
  }
  if (
    !['NACIONAL', 'INTERNACIONAL'].includes(localizacao) ||
    ![0, 1].includes(statusEmpregabilidade) ||
    !['Sim', 'Não'].includes(cargoAlinhadoArea)
  ) {
    throw new ErroCadastro('Dados do egresso inválidos.');
  }

  const empregado = statusEmpregabilidade === 1;
  if (empregado && (!cargoAtual?.trim() || !MODALIDADES.includes(modalidade) || !NIVEIS.includes(nivelCargo))) {
    throw new ErroCadastro('Informe corretamente os dados profissionais do egresso.');
  }

  return {
    empregado,
    localizacao,
    cargoAlinhado: empregado ? cargoAlinhadoArea === 'Sim' : null,
    modalidade: empregado ? modalidade : null,
    cargoAtual: empregado ? cargoAtual.trim().slice(0, 100) : null,
    nivelCargo: empregado ? nivelCargo : 'NAOATUA',
    dataConclusao,
  };
}

function validarHistorico(historicoAcademico) {
  if (historicoAcademico === undefined) return [];
  if (!Array.isArray(historicoAcademico)) {
    throw new ErroCadastro('O histórico acadêmico deve ser uma lista.');
  }
  return historicoAcademico.map((p) => {
    if (
      typeof p?.periodo !== 'string' ||
      !p.periodo.trim() ||
      p.periodo.trim().length > 10 ||
      !Array.isArray(p.disciplinasReprovadas) ||
      !p.disciplinasReprovadas.every((d) => typeof d === 'string')
    ) {
      throw new ErroCadastro('Dados de período acadêmico inválidos.');
    }
    return { periodo: p.periodo.trim(), trancou: !!p.trancou, reprovadas: p.disciplinasReprovadas };
  });
}

route.post('/cadastros', limiteEnvio, async (req, res) => {
  const {
    tipoCadastro, nome, email, senha, matricula, sexo,
    dataIngresso, anoIngresso, periodoIngresso, status,
    historicoAcademico, egresso,
  } = req.body;

  try {
    // Validações básicas
    if (
      !['aluno', 'egresso'].includes(tipoCadastro) ||
      typeof nome !== 'string' || !nome.trim() ||
      typeof email !== 'string' || !EMAIL_VALIDO.test(email.trim()) ||
      typeof senha !== 'string' ||
      typeof matricula !== 'string' || !matricula.trim() ||
      !DATA_VALIDA.test(dataIngresso || '') ||
      !Number.isInteger(anoIngresso)
    ) {
      throw new ErroCadastro('Dados obrigatórios inválidos ou ausentes.');
    }
    if (senha.length < 8) {
      throw new ErroCadastro('A senha deve ter pelo menos 8 caracteres.');
    }
    // o bcrypt só considera os primeiros 72 bytes: o resto seria ignorado sem aviso
    if (Buffer.byteLength(senha, 'utf8') > 72) {
      throw new ErroCadastro('A senha pode ter no máximo 72 caracteres.');
    }
    if (matricula.trim().length > 10) {
      throw new ErroCadastro('A matrícula deve ter no máximo 10 caracteres.');
    }
    // Período sempre no formato ANO.PERÍODO e com o mesmo ano do ingresso.
    if (typeof periodoIngresso !== 'string' || !/^\d{4}\.[12]$/.test(periodoIngresso.trim())) {
      throw new ErroCadastro('O período de ingresso deve estar no formato ANO.PERÍODO (ex.: 2026.1).');
    }
    if (Number(periodoIngresso.trim().slice(0, 4)) !== anoIngresso) {
      throw new ErroCadastro('O ano do período de ingresso não bate com o ano de ingresso.');
    }
    if (!STATUS_PERMITIDOS.includes(status)) {
      throw new ErroCadastro('Status acadêmico inválido.');
    }
    if (tipoCadastro === 'egresso' && status !== 'CONCLUIDO') {
      throw new ErroCadastro('O status acadêmico de um egresso deve ser CONCLUIDO.');
    }

    const dadosEgresso = tipoCadastro === 'egresso' ? validarEgresso(egresso, dataIngresso) : null;
    const historico = tipoCadastro === 'aluno' ? validarHistorico(historicoAcademico) : [];

    const senhaHash = await bcrypt.hash(senha, 10);

    // Todo cadastro nasce DEPENDENTE (padrão da coluna): só o coordenador valida.
    const ids = await db.transacao(async (cliente) => {
      const { rows: [usuario] } = await cliente.query(
        `INSERT INTO usuario (nome, email, senha, matricula)
         VALUES ($1, $2, $3, $4) RETURNING id`,
        [nome.trim().slice(0, 255), email.trim().toLowerCase(), senhaHash, matricula.trim()]
      );

      const { rows: [aluno] } = await cliente.query(
        `INSERT INTO aluno (usuario_id, sexo, periodo_ingresso, ano_ingresso, data_ingresso, status)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [usuario.id, typeof sexo === 'string' && sexo.trim() ? sexo.trim().slice(0, 20) : null,
         periodoIngresso.trim(), anoIngresso, dataIngresso, status]
      );

      for (const p of historico) {
        await cliente.query(
          `INSERT INTO historico_academico (aluno_id, periodo, trancou, disciplinas_reprovadas)
           VALUES ($1, $2, $3, $4)`,
          [aluno.id, p.periodo, p.trancou, JSON.stringify(p.reprovadas)]
        );
      }

      if (dadosEgresso) {
        const e = dadosEgresso;
        await cliente.query(
          `INSERT INTO egresso
             (aluno_id, status_empregabilidade, localizacao, cargo_alinhado_area,
              modalidade, cargo_atual, nivel_cargo, data_conclusao)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [aluno.id, e.empregado, e.localizacao, e.cargoAlinhado, e.modalidade, e.cargoAtual, e.nivelCargo, e.dataConclusao]
        );
      }

      return { usuarioId: usuario.id, alunoId: aluno.id };
    });

    return res.status(201).json({
      mensagem: tipoCadastro === 'aluno' ? 'Aluno cadastrado com sucesso!' : 'Egresso cadastrado com sucesso!',
      tipoCadastro,
      ...ids,
    });
  } catch (erro) {
    if (erro instanceof ErroCadastro) {
      return res.status(400).json({ erro: erro.message });
    }
    if (erro.code === db.ERRO_DUPLICADO) {
      return res.status(409).json({ erro: 'Este email ou matrícula já está cadastrado.' });
    }
    if (erro.code === '23514' || erro.code === '22007' || erro.code === '22008') {
      // CHECK do banco ou data inválida (ex.: 2026-02-31)
      return res.status(400).json({ erro: 'Dados inválidos.' });
    }
    console.error('Erro ao cadastrar aluno/egresso:', erro);
    return res.status(500).json({ erro: 'Erro ao cadastrar aluno ou egresso.' });
  }
});

module.exports = route;
