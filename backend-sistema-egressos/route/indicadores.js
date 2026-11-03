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


// TSG: Taxa de Sucesso na Graduação, calculada por coorte de ingresso.
// GET /api/tsg?prazo=10
//  - coorte = semestre de ingresso (ex.: 2000.2)
//  - tsgFinal : concluídos (em qualquer época) / ingressantes da coorte
//  - tsgPrazo : concluídos em até `prazo` semestres (contando o de ingresso) / ingressantes.
//               Só existe (não é null) quando TODA a coorte já teve `prazo` semestres para concluir.
// A coorte vem de inst_discente (ano_ingresso, periodo_ingresso); o status final, de status_atual;
// o semestre de conclusão, do primeiro período CONCLUÍDO em inst_situacao_periodo.
route.get('/api/tsg', (req, res) => {
  const prazo = Math.min(Math.max(parseInt(req.query.prazo, 10) || 10, 1), 30);

  // índice de semestre = ano * 2 + periodo (2000.2 -> 4002, 2001.1 -> 4003 ...)
  const sql = `
    SELECT
      d.ano_ingresso AS ano,
      d.periodo_ingresso AS periodo,
      COUNT(*) AS ingressantes,
      SUM(d.status_atual LIKE 'CONCLU%') AS concluidos,
      SUM(d.status_atual LIKE 'CONCLU%' AND c.sem_conclusao IS NULL) AS concluidos_sem_data,
      SUM(
        d.status_atual LIKE 'CONCLU%'
        AND c.sem_conclusao IS NOT NULL
        AND c.sem_conclusao - (d.ano_ingresso * 2 + d.periodo_ingresso) + 1 <= ?
      ) AS concluidos_no_prazo,
      SUM(d.status_atual LIKE 'ATIVO%') AS ativos,
      SUM(d.status_atual = 'TRANCADO') AS trancados,
      SUM(d.status_atual IN ('CANCELADO', 'DESLIGADO', 'EXCLUÍDO')) AS evadidos,
      SUM(d.status_atual = 'DESCONHECIDO') AS desconhecidos,
      (MAX(d.ano_ingresso * 2 + d.periodo_ingresso) + ? - 1 <= r.sem_max) AS prazo_completo
    FROM inst_discente d
    CROSS JOIN (
      SELECT MAX(ano * 2 + periodo) AS sem_max
        FROM inst_situacao_periodo
    ) r
    LEFT JOIN (
      SELECT id_discente_mascarado, MIN(ano * 2 + periodo) AS sem_conclusao
        FROM inst_situacao_periodo
       WHERE status LIKE 'CONCLU%'
       GROUP BY id_discente_mascarado
    ) c ON c.id_discente_mascarado = d.id_discente_mascarado
    GROUP BY d.ano_ingresso, d.periodo_ingresso, r.sem_max
    ORDER BY ano, periodo
  `;

  db.query(sql, [prazo, prazo], (erro, linhas) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({ erro: 'Erro ao calcular TSG', detalhe: erro.sqlMessage });
    }

    const coortes = linhas.map((l) => {
      const ingressantes = Number(l.ingressantes);
      const concluidos = Number(l.concluidos);
      const concluidosNoPrazo = Number(l.concluidos_no_prazo);
      const prazoCompleto = Number(l.prazo_completo) === 1;
      const periodo = Number(l.periodo);
      const pct = (n) => (ingressantes ? Number(((n / ingressantes) * 100).toFixed(1)) : 0);

      return {
        ano: Number(l.ano),
        periodo,
        rotulo: `${l.ano}.${periodo}`,
        ingressantes,
        concluidos,
        concluidosNoPrazo,
        concluidosSemData: Number(l.concluidos_sem_data),
        ativos: Number(l.ativos),
        trancados: Number(l.trancados),
        evadidos: Number(l.evadidos),
        desconhecidos: Number(l.desconhecidos),
        prazoCompleto,
        tsgFinal: pct(concluidos),
        tsgPrazo: prazoCompleto ? pct(concluidosNoPrazo) : null,
      };
    });

    res.status(200).json({ prazo, coortes });
  });
});


// Discentes além do prazo, com base em inst_discente e inst_situacao_periodo.
// GET /api/alem-do-prazo?prazo=10&semestres=10&ano=2026&periodo=1&trancados=1
//  - prazo      : prazo em semestres (padrão 10). Além do prazo = semestres decorridos desde o ingresso > prazo
//  - semestres  : limite de semestres efetivamente cursados (status ATIVO) (padrão = prazo)
//  - ano/periodo: semestre de referência (padrão = último semestre existente em inst_situacao_periodo)
//  - trancados  : 1 para contar TRANCADO como discente do curso (padrão 0: só ATIVO*)
// Retorna o total e o detalhamento por ano de ingresso.
route.get('/api/alem-do-prazo', (req, res) => {
  const limitar = (n, padrao) => Math.min(Math.max(parseInt(n, 10) || padrao, 1), 30);
  const prazo = limitar(req.query.prazo, 10);
  const semestres = limitar(req.query.semestres, prazo);
  const incluirTrancados = req.query.trancados === '1';

  const anoRef = parseInt(req.query.ano, 10);
  const periodoRef = parseInt(req.query.periodo, 10);
  const temReferencia = Number.isInteger(anoRef) && (periodoRef === 1 || periodoRef === 2);

  // semestre de referência: informado, ou o mais recente da situação por período (só períodos 1 e 2)
  const sqlReferencia = temReferencia
    ? 'SELECT ? AS ano, ? AS periodo'
    : `SELECT ano, periodo
         FROM inst_situacao_periodo
        WHERE periodo IN (1, 2)
        ORDER BY ano DESC, periodo DESC
        LIMIT 1`;
  const paramsReferencia = temReferencia ? [anoRef, periodoRef] : [];

  const filtroStatus = incluirTrancados
    ? "(s.status LIKE 'ATIVO%' OR s.status = 'TRANCADO')"
    : "s.status LIKE 'ATIVO%'";

  // índice de semestre = ano * 2 + periodo; o semestre de ingresso conta como o 1º
  const sql = `
    SELECT
      d.ano_ingresso AS ano_ingresso,
      r.ano AS ano_ref,
      r.periodo AS periodo_ref,
      COUNT(*) AS ativos,
      SUM((r.ano * 2 + r.periodo) - (d.ano_ingresso * 2 + d.periodo_ingresso) + 1 > ?) AS alem_prazo,
      SUM(IFNULL(c.sem_cursados, 0) > ?) AS acima_semestres
    FROM (${sqlReferencia}) r
    JOIN inst_situacao_periodo s
      ON s.ano = r.ano AND s.periodo = r.periodo AND ${filtroStatus}
    JOIN inst_discente d
      ON d.id_discente_mascarado = s.id_discente_mascarado
    LEFT JOIN (
      SELECT id_discente_mascarado, COUNT(*) AS sem_cursados
        FROM inst_situacao_periodo
       WHERE status LIKE 'ATIVO%' AND periodo IN (1, 2)
       GROUP BY id_discente_mascarado
    ) c ON c.id_discente_mascarado = d.id_discente_mascarado
    GROUP BY d.ano_ingresso, r.ano, r.periodo
    ORDER BY d.ano_ingresso
  `;

  db.query(sql, [prazo, semestres, ...paramsReferencia], (erro, linhas) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({ erro: 'Erro ao calcular discentes além do prazo', detalhe: erro.sqlMessage });
    }

    const pct = (n, total) => (total ? Number(((n / total) * 100).toFixed(1)) : 0);

    const porIngresso = linhas.map((l) => {
      const ativos = Number(l.ativos);
      const alemPrazo = Number(l.alem_prazo);
      const acimaSemestres = Number(l.acima_semestres);
      return {
        anoIngresso: Number(l.ano_ingresso),
        ativos,
        alemPrazo,
        percentualAlemPrazo: pct(alemPrazo, ativos),
        acimaSemestres,
        percentualAcimaSemestres: pct(acimaSemestres, ativos),
      };
    });

    const total = porIngresso.reduce(
      (acc, l) => ({
        ativos: acc.ativos + l.ativos,
        alemPrazo: acc.alemPrazo + l.alemPrazo,
        acimaSemestres: acc.acimaSemestres + l.acimaSemestres,
      }),
      { ativos: 0, alemPrazo: 0, acimaSemestres: 0 }
    );

    const referencia = linhas.length
      ? { ano: Number(linhas[0].ano_ref), periodo: Number(linhas[0].periodo_ref) }
      : temReferencia
        ? { ano: anoRef, periodo: periodoRef }
        : null;

    res.status(200).json({
      referencia: referencia && { ...referencia, rotulo: `${referencia.ano}.${referencia.periodo}` },
      prazo,
      semestres,
      incluirTrancados,
      total: {
        ...total,
        percentualAlemPrazo: pct(total.alemPrazo, total.ativos),
        percentualAcimaSemestres: pct(total.acimaSemestres, total.ativos),
      },
      porIngresso,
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