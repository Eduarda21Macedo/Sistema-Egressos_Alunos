const express = require('express');
const db = require('../db');
const limiteEnvio = require('../middlewares/limiteEnvio');
const upload = require('../middlewares/upload');
const auth = require('../middlewares/auth');
const route = express.Router();
const bcrypt = require('bcrypt');

route.post('/cadastros', limiteEnvio, async (req, res) => {
  const {
    tipoCadastro,
    nome,
    email,
    senha,
    matricula,
    sexo,
    dataIngresso,
    anoIngresso,
    periodoIngresso,
    status,
    historicoAcademico,
    egresso,
  } = req.body;

  // Todo cadastro nasce DEPENDENTE. Ignora o que vier do cliente: só o coordenador
  // valida, e VALIDADO libera postar depoimentos e notícias.
  const validacao = 'DEPENDENTE';

  // Validações básicas
  if (
    !['aluno', 'egresso'].includes(tipoCadastro) ||
    !nome?.trim() ||
    !email?.trim() ||
    !senha ||
    !matricula?.trim() ||
    !dataIngresso ||
    !periodoIngresso?.trim() ||
    !Number.isInteger(anoIngresso)
  ) {
    return res.status(400).json({
      erro: 'Dados obrigatórios inválidos ou ausentes.',
    });
  }

  if (matricula.trim().length > 10) {
    return res.status(400).json({
      erro: 'A matrícula deve ter no máximo 10 caracteres.',
    });
  }

  if (tipoCadastro === 'egresso' && !egresso?.dataConclusao) {
    return res.status(400).json({
      erro: 'A data de conclusão é obrigatória para egressos.',
    });
  }

  const statusPermitidos = [
    'ATIVO',
    'TRANCADO',
    'JUBILADO',
    'EVADIDO',
    'DESLIGADO',
    'CONCLUIDO',
    'ABANDONO',
  ];

  if (!statusPermitidos.includes(status)) {
    return res.status(400).json({
      erro: 'Status acadêmico inválido.',
    });
  }

  if (tipoCadastro === 'egresso' && status !== 'CONCLUIDO') {
    return res.status(400).json({
      erro: 'O status acadêmico de um egresso deve ser CONCLUIDO.',
    });
  }

  const connection = await db.promise().getConnection();

  try {
    await connection.beginTransaction();

    // 1. Gerar hash da senha
    const senhaHash = await bcrypt.hash(senha, 10);

    // 2. Criar usuário
    const [resultadoUsuario] = await connection.execute(
      `INSERT INTO usuario
        (nome, email, senha, matricula)
       VALUES (?, ?, ?, ?)`,
      [
        nome.trim(),
        email.trim(),
        senhaHash,
        matricula.trim(),
      ]
    );

    const usuarioId = resultadoUsuario.insertId;

    // 3. Criar aluno vinculado ao usuário
    const [resultadoAluno] = await connection.execute(
      `INSERT INTO aluno
        (
          usuario_id,
          sexo,
          periodo_ingresso,
          ano_ingresso,
          data_ingresso,
          status,
          validacao
        )
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        usuarioId,
        sexo || null,
        periodoIngresso.trim(),
        anoIngresso,
        dataIngresso,
        status,
        validacao,
      ]
    );

    const alunoId = resultadoAluno.insertId;

    // 4. Salvar histórico acadêmico, quando informado
    if (
      tipoCadastro === 'aluno' &&
      historicoAcademico !== undefined &&
      !Array.isArray(historicoAcademico)
    ) {
      throw new Error('O histórico acadêmico deve ser uma lista.');
    }

    if (tipoCadastro === 'aluno') {
      for (const periodo of historicoAcademico || []) {
        if (
          !periodo.periodo?.trim() ||
          !Array.isArray(periodo.disciplinasReprovadas)
        ) {
          throw new Error('Dados de período acadêmico inválidos.');
        }

        await connection.execute(
          `INSERT INTO historico_academico
            (
              aluno_id,
              periodo,
              trancou,
              disciplinas_reprovadas
            )
           VALUES (?, ?, ?, ?)`,
          [
            alunoId,
            periodo.periodo.trim(),
            periodo.trancou ? 1 : 0,
            JSON.stringify(periodo.disciplinasReprovadas),
          ]
        );
      }
    }

    // 5. Se for egresso, criar seu registro específico
    if (tipoCadastro === 'egresso') {
      const {
        dataConclusao,
        statusAtual,
        statusEmpregabilidade,
        localizacao,
        cargoAlinhadoArea,
        modalidade,
        cargoAtual,
        nivelCargo,
      } = egresso;

      const modalidadesPermitidas = [
        'PRESENCIAL',
        'REMOTO',
        'HIBRIDO',
      ];

      const niveisPermitidos = [
        'NAOATUA',
        'ESTAGIO',
        'JUNIOR',
        'PLENO',
        'SENIOR',
        'GERÊNCIA',
      ];

      if (
        statusAtual !== 'CONCLUÍDO' ||
        !['NACIONAL', 'INTERNACIONAL'].includes(localizacao) ||
        ![0, 1].includes(statusEmpregabilidade) ||
        !['Sim', 'Não'].includes(cargoAlinhadoArea) ||
        !dataConclusao
      ) {
        throw new Error('Dados do egresso inválidos.');
      }

      if (dataConclusao < dataIngresso) {
        throw new Error(
          'A conclusão não pode ser anterior ao ingresso no curso.'
        );
      }

      if (statusEmpregabilidade === 1) {
        if (
          !cargoAtual?.trim() ||
          !modalidadesPermitidas.includes(modalidade) ||
          !niveisPermitidos.includes(nivelCargo)
        ) {
          throw new Error(
            'Informe corretamente os dados profissionais do egresso.'
          );
        }
      }

      await connection.execute(
        `INSERT INTO egresso
          (
            aluno_id,
            status_atual,
            status_empregabilidade,
            localizacao,
            cargo_alinhado_area,
            modalidade,
            cargo_atual,
            nivel_cargo,
            data_conclusao
          )
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          alunoId,
          statusAtual,
          statusEmpregabilidade,
          localizacao,
          cargoAlinhadoArea,
          statusEmpregabilidade === 1 ? modalidade : null,
          statusEmpregabilidade === 1 ? cargoAtual.trim() : null,
          statusEmpregabilidade === 1 ? nivelCargo : 'NAOATUA',
          dataConclusao,
        ]
      );
    }

    // 6. Confirmar todas as operações
    await connection.commit();

    return res.status(201).json({
      mensagem:
        tipoCadastro === 'aluno'
          ? 'Aluno cadastrado com sucesso!'
          : 'Egresso cadastrado com sucesso!',
      tipoCadastro,
      usuarioId,
      alunoId,
    });
  } catch (erro) {
    await connection.rollback();

    console.error('Erro ao cadastrar aluno/egresso:', erro);

    if (erro.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        erro: 'Este email ou matrícula já está cadastrado.',
      });
    }

    if (erro.message?.includes('inválidos') ||
        erro.message?.includes('obrigatória') ||
        erro.message?.includes('anterior')) {
      return res.status(400).json({
        erro: erro.message,
      });
    }

    return res.status(500).json({
      erro: 'Erro ao cadastrar aluno ou egresso.',
    });
  } finally {
    connection.release();
  }
});


module.exports = route;