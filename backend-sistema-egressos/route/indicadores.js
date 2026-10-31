const express = require('express');
const db = require('../db');
const route = express.Router();


// Filtro que mantém os indicadores idênticos aos de antes da nova modelagem:
// o import antigo só guardava matrículas com status exatamente APROVADO ou REPROVADO.
// (Para incluir as reprovações por falta, acrescente 'REP. FALTA' e 'REPROVADO POR MÉDIA E POR FALTAS' na lista.)
const FILTRO_MATRICULA = "status_matricula IN ('APROVADO', 'REPROVADO')";

// alunos: ingresso + status
route.get('/api/discente', (req, res) => {
  db.query(
    `SELECT id_discente_mascarado, ano_ingresso, periodo_ingresso, status_atual
       FROM inst_discente`,
    (erro, resultado) => {
      if (erro) {
        console.error(erro);
        return res.status(500).json({ erro: 'Falha ao buscar discentes' });
      }
      res.status(200).json(resultado);
    }
  );
});

// matrículas: uma linha por discente/período
route.get('/api/matriculas', (req, res) => {
  db.query(
    `SELECT DISTINCT id_discente_mascarado, ano_matricula, periodo_matricula
       FROM inst_matricula_componente
      WHERE ${FILTRO_MATRICULA}`,
    (erro, resultado) => {
      if (erro) {
        console.error(erro);
        return res.status(500).json({ erro: 'Falha ao buscar matrículas' });
      }
      res.status(200).json(resultado);
    }
  );
});

// Mesmo formato que o dashboard já consome (antes vinha de historico.js)
route.get('/dadosinstitucional', (req, res) => {
  db.query(
    `SELECT id_discente_mascarado, codigo_componente, nome_componente,
            ano_matricula, periodo_matricula, status_matricula
       FROM inst_matricula_componente
      WHERE ${FILTRO_MATRICULA}`,
    (erro, resultado) => {
      if (erro) {
        console.error(erro);
        return res.status(500).json({ erro: 'Erro ao buscar dados institucional' });
      }
      res.status(200).json(resultado);
    }
  );
});

// Mesmo formato que o dashboard já consome (antes vinha de alunos.js).
// O import antigo só guardava TRANCADO/DESTRANCADO.
route.get('/situacaodiscente', (req, res) => {
  db.query(
    `SELECT ano, periodo, id_discente_mascarado, vinculo, status
       FROM inst_situacao_periodo
      WHERE status IN ('TRANCADO', 'DESTRANCADO')`,
    (erro, resultado) => {
      if (erro) {
        console.error(erro);
        return res.status(500).json({ erro: 'Erro ao buscar situação discente' });
      }
      res.status(200).json(resultado);
    }
  );
});

// concluídos por ano (ano de conclusão = último ano com matrícula), com divisão por sexo
route.get('/egresso-institucional/por-ano', (req, res) => {
  const sql = `
    SELECT
      m.ano AS ano,
      COUNT(*) AS quantidade,
      SUM(d.sexo = 'F') AS feminino,
      SUM(d.sexo = 'M') AS masculino
    FROM inst_discente d
    JOIN (
      SELECT id_discente_mascarado, MAX(ano_matricula) AS ano
        FROM inst_matricula_componente
       WHERE ${FILTRO_MATRICULA}
       GROUP BY id_discente_mascarado
    ) m ON m.id_discente_mascarado = d.id_discente_mascarado
    WHERE d.status_atual LIKE 'CONCLU%'
    GROUP BY m.ano
    ORDER BY m.ano
  `;
  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({ erro: 'Erro ao buscar egressos por ano', detalhe: erro.sqlMessage });
    }
    res.status(200).json(resultado);
  });
});

route.get('/alunos/alem-do-prazo', (req, res) => {
  const anos = Number(req.query.anos) || 4;
  const ano = Number(req.query.ano) || new Date().getFullYear();

  const hoje = new Date().toISOString().slice(0, 10);
  const fimDoAno = `${ano}-12-31`;
  const dataRef = fimDoAno > hoje ? hoje : fimDoAno;

  const sql = `
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(dataIngresso <= DATE_SUB(?, INTERVAL ? YEAR)), 0) AS alem_prazo
    FROM alunos
    WHERE dataIngresso IS NOT NULL
      AND dataIngresso <= ?
      AND (dataConclusao IS NULL OR dataConclusao > ?)
  `;

  db.query(sql, [dataRef, anos, dataRef, dataRef], (erro, resultado) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({ erro: 'Erro ao calcular indicador' });
    }
    const total = Number(resultado[0].total);
    const quantidade = Number(resultado[0].alem_prazo);
    res.status(200).json({
      total,
      quantidade,
      percentual: total ? Number(((quantidade / total) * 100).toFixed(1)) : 0,
    });
  });
});


route.get('/api/ativos-por-ano', (req, res) => {
  const ano = Number(req.query.ano);

  const sql = `
    SELECT d.sexo, COUNT(DISTINCT m.id_discente_mascarado) AS quantidade
    FROM inst_matricula_componente AS m
    JOIN inst_discente AS d
      ON d.id_discente_mascarado = m.id_discente_mascarado
    WHERE m.ano_matricula = ?
      AND m.${FILTRO_MATRICULA}
    GROUP BY d.sexo
  `;

  db.query(sql, [ano], (erro, resultado) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({
        erro: 'Erro ao buscar ativos por ano',
        detalhe: erro.sqlMessage,
      });
    }
    let masculino = 0, feminino = 0, naoInformado = 0;
    resultado.forEach((r) => {
      const sexo = (r.sexo || '').toString().trim().toUpperCase();
      if (sexo === 'M' || sexo === 'MASCULINO') masculino += r.quantidade;
      else if (sexo === 'F' || sexo === 'FEMININO') feminino += r.quantidade;
      else naoInformado += r.quantidade;
    });
    res.status(200).json({
      total: masculino + feminino + naoInformado,
      masculino,
      feminino,
      naoInformado,
    });
  });
});


// atualizar cadastro de aluno
route.put('/alunos/:id', (req, res) => {
  const { nome, matricula, status, dataIngresso, dataConclusao, periodo_ingresso } = req.body;
  const dataConclusaoFinal = dataConclusao === '' ? null : dataConclusao;

  db.query(
    'UPDATE alunos SET nome=?, matricula=?, status=?, dataIngresso=?, dataConclusao=?, periodo_ingresso=? WHERE id=?',
    [nome, matricula, status, dataIngresso, dataConclusaoFinal, periodo_ingresso, req.params.id],
    (erro, r) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao atualizar aluno' });
      if (r.affectedRows === 0) return res.status(404).json({ erro: 'Aluno não encontrado' });
      res.status(200).json({ mensagem: 'Aluno atualizado!' });
    }
  );
});

module.exports = route;