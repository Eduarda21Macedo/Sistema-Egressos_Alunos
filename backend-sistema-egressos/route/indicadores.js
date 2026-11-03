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



route.get('/api/disciplinas', (req, res) => {
  db.query(
    `SELECT DISTINCT nome_componente
       FROM inst_matricula_componente
      WHERE nome_componente IS NOT NULL
        AND TRIM(nome_componente) <> ''
      ORDER BY nome_componente ASC`,
    (erro, resultado) => {
      if (erro) {
        console.error(erro);
        return res.status(500).json({
          erro: 'Falha ao buscar disciplinas'
        });      }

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


// TSG: Taxa de Sucesso na Graduação, calculada por coorte de ingresso.
// GET /api/tsg?agrupar=ano|semestre&prazo=10
//  - tsgFinal : concluídos (em qualquer época) / ingressantes da coorte
//  - tsgPrazo : concluídos em até `prazo` semestres (contando o de ingresso) / ingressantes.
//               Só existe (não é null) quando TODA a coorte já teve `prazo` semestres para concluir.
// A coorte vem de inst_discente (ano_ingresso, periodo_ingresso); o status final, de status_atual;
// o semestre de conclusão, do primeiro período CONCLUÍDO em inst_situacao_periodo.
route.get('/api/tsg', (req, res) => {
  const porSemestre = req.query.agrupar === 'semestre';
  const prazo = Math.min(Math.max(parseInt(req.query.prazo, 10) || 10, 1), 30);

  const colunaPeriodo = porSemestre ? 'd.periodo_ingresso' : 'NULL';
  const groupPeriodo = porSemestre ? ', d.periodo_ingresso' : '';

  // índice de semestre = ano * 2 + periodo (2000.2 -> 4002, 2001.1 -> 4003 ...)
  const sql = `
    SELECT
      d.ano_ingresso AS ano,
      ${colunaPeriodo} AS periodo,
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
    GROUP BY d.ano_ingresso${groupPeriodo}, r.sem_max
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
      const periodo = l.periodo === null ? null : Number(l.periodo);
      const pct = (n) => (ingressantes ? Number(((n / ingressantes) * 100).toFixed(1)) : 0);

      return {
        ano: Number(l.ano),
        periodo,
        rotulo: periodo === null ? String(l.ano) : `${l.ano}.${periodo}`,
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

    res.status(200).json({ agrupar: porSemestre ? 'semestre' : 'ano', prazo, coortes });
  });
});


// ---------------------------------------------------------------------------
// Helpers dos indicadores de tempo de conclusão e evasão.
// Índice de semestre = ano * 2 + periodo (mesma convenção do TSG).
// Duração em semestres CONTA o semestre de ingresso (ingressou 2020.1 e concluiu 2023.2 = 8).
// ---------------------------------------------------------------------------
const ehConcluido = (status) => String(status || '').toUpperCase().startsWith('CONCLU');
const STATUS_EVADIDO = ['CANCELADO', 'DESLIGADO', 'EXCLUÍDO']; // mesmo critério de "evadidos" do TSG
const arred1 = (n) => Number(n.toFixed(1));
const mediaLista = (lista) => lista.reduce((soma, x) => soma + x, 0) / lista.length;
function medianaLista(lista) {
  const o = [...lista].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
}
function rotuloSemestre(indice) {
  const ano = Math.floor((indice - 1) / 2);
  return `${ano}.${indice - ano * 2}`;
}


// Tempo médio de conclusão, por coorte de ingresso.
// GET /api/tempo-conclusao?agrupar=ano|semestre&prazo=12
//  - considera só quem concluiu E tem semestre de conclusão em inst_situacao_periodo
//    (os "concluídos sem data" são contados à parte, como no TSG).
//  - prazoCompleto: a coorte inteira já teve `prazo` semestres para concluir. Em coortes
//    incompletas a média é ENVIESADA PARA BAIXO (só os que concluíram rápido aparecem ainda).
//  - "geral" usa só coortes completas, justamente para não carregar esse viés.
route.get('/api/tempo-conclusao', (req, res) => {
  const porSemestre = req.query.agrupar === 'semestre';
  const prazo = Math.min(Math.max(parseInt(req.query.prazo, 10) || 12, 1), 30);

  const sql = `
    SELECT d.ano_ingresso AS ano,
           d.periodo_ingresso AS periodo,
           d.status_atual AS status_atual,
           c.sem_conclusao AS sem_conclusao,
           r.sem_max AS sem_max
      FROM inst_discente d
     CROSS JOIN (
       SELECT MAX(ano * 2 + periodo) AS sem_max FROM inst_situacao_periodo
     ) r
      LEFT JOIN (
       SELECT id_discente_mascarado, MIN(ano * 2 + periodo) AS sem_conclusao
         FROM inst_situacao_periodo
        WHERE status LIKE 'CONCLU%'
        GROUP BY id_discente_mascarado
     ) c ON c.id_discente_mascarado = d.id_discente_mascarado
  `;

  db.query(sql, (erro, linhas) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({ erro: 'Erro ao calcular tempo de conclusão', detalhe: erro.sqlMessage });
    }

    const semMax = linhas.length ? Number(linhas[0].sem_max) : 0;
    const mapa = {};

    linhas.forEach((l) => {
      const ano = Number(l.ano);
      const periodo = Number(l.periodo);
      const chave = porSemestre ? `${ano}.${periodo}` : String(ano);
      if (!mapa[chave]) {
        mapa[chave] = {
          ano,
          periodo: porSemestre ? periodo : null,
          rotulo: chave,
          ingressantes: 0,
          concluidos: 0,
          concluidosSemData: 0,
          duracoesInvalidas: 0,
          duracoes: [],
          maxSemIngresso: 0,
        };
      }
      const c = mapa[chave];
      const semIngresso = ano * 2 + periodo;
      c.ingressantes++;
      c.maxSemIngresso = Math.max(c.maxSemIngresso, semIngresso);

      if (!ehConcluido(l.status_atual)) return;
      c.concluidos++;
      if (l.sem_conclusao === null || l.sem_conclusao === undefined) {
        c.concluidosSemData++;
        return;
      }
      const duracao = Number(l.sem_conclusao) - semIngresso + 1;
      if (duracao < 1) c.duracoesInvalidas++; // conclusão antes do ingresso: dado inconsistente
      else c.duracoes.push(duracao);
    });

    const lista = Object.values(mapa).sort((a, b) => a.ano - b.ano || (a.periodo || 0) - (b.periodo || 0));

    const duracoesCompletas = [];
    const coortes = lista.map((c) => {
      const prazoCompleto = c.maxSemIngresso + prazo - 1 <= semMax;
      const d = c.duracoes;
      if (prazoCompleto) duracoesCompletas.push(...d);
      return {
        ano: c.ano,
        periodo: c.periodo,
        rotulo: c.rotulo,
        ingressantes: c.ingressantes,
        concluidos: c.concluidos,
        concluidosComData: d.length,
        concluidosSemData: c.concluidosSemData,
        duracoesInvalidas: c.duracoesInvalidas,
        prazoCompleto,
        mediaSemestres: d.length ? arred1(mediaLista(d)) : null,
        medianaSemestres: d.length ? medianaLista(d) : null,
        minSemestres: d.length ? Math.min(...d) : null,
        maxSemestres: d.length ? Math.max(...d) : null,
        mediaAnos: d.length ? arred1(mediaLista(d) / 2) : null,
      };
    });

    res.status(200).json({
      agrupar: porSemestre ? 'semestre' : 'ano',
      prazo,
      geral: {
        concluidosComData: duracoesCompletas.length,
        mediaSemestres: duracoesCompletas.length ? arred1(mediaLista(duracoesCompletas)) : null,
        medianaSemestres: duracoesCompletas.length ? medianaLista(duracoesCompletas) : null,
        mediaAnos: duracoesCompletas.length ? arred1(mediaLista(duracoesCompletas) / 2) : null,
      },
      coortes,
    });
  });
});


// Em que semestre o aluno evade.
// GET /api/evasao?ingresso=todas|<ano de ingresso>
//  - evadido = status_atual CANCELADO / DESLIGADO / EXCLUÍDO (mesmo critério do TSG).
//  - semestre da evasão = primeiro período DESLIGADO/ABANDONO em inst_situacao_periodo.
//    Se o aluno não tem esse registro (ex.: CANCELADO), usa o ÚLTIMO semestre com registro
//    na situação por período (aproximação, contada em "aproximados").
//  - distribuicaoCurso: em qual semestre DO CURSO saiu (1 = semestre de ingresso).
//  - distribuicaoCalendario: em qual semestre do calendário saiu (2019.1, 2019.2...).
const LIMITE_SEMESTRE_CURSO = 16; // 16 em diante é agrupado em "16+"

route.get('/api/evasao', (req, res) => {
  const anoFiltro = req.query.ingresso && req.query.ingresso !== 'todas'
    ? parseInt(req.query.ingresso, 10)
    : null;

  const sql = `
    SELECT d.ano_ingresso AS ano,
           d.periodo_ingresso AS periodo,
           d.status_atual AS status_atual,
           e.sem_evasao AS sem_evasao,
           u.sem_ultimo AS sem_ultimo
      FROM inst_discente d
      LEFT JOIN (
       SELECT id_discente_mascarado, MIN(ano * 2 + periodo) AS sem_evasao
         FROM inst_situacao_periodo
        WHERE status IN ('DESLIGADO', 'ABANDONO')
        GROUP BY id_discente_mascarado
     ) e ON e.id_discente_mascarado = d.id_discente_mascarado
      LEFT JOIN (
       SELECT id_discente_mascarado, MAX(ano * 2 + periodo) AS sem_ultimo
         FROM inst_situacao_periodo
        GROUP BY id_discente_mascarado
     ) u ON u.id_discente_mascarado = d.id_discente_mascarado
  `;

  db.query(sql, (erro, linhas) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({ erro: 'Erro ao calcular evasão', detalhe: erro.sqlMessage });
    }

    const anosIngresso = [...new Set(linhas.map((l) => Number(l.ano)))].sort((a, b) => a - b);
    const doFiltro = anoFiltro === null ? linhas : linhas.filter((l) => Number(l.ano) === anoFiltro);
    const evadidos = doFiltro.filter((l) => STATUS_EVADIDO.includes(l.status_atual));

    const porSemestreCurso = {};
    const porCalendario = {};
    let comData = 0;
    let semData = 0;
    let inconsistentes = 0;
    let aproximados = 0;
    const duracoes = [];

    evadidos.forEach((l) => {
      let sem = l.sem_evasao;
      let aproximado = false;
      if (sem === null || sem === undefined) {
        sem = l.sem_ultimo;
        aproximado = true;
      }
      if (sem === null || sem === undefined) {
        semData++;
        return;
      }
      sem = Number(sem);
      const relativo = sem - (Number(l.ano) * 2 + Number(l.periodo)) + 1;
      if (relativo < 1) {
        inconsistentes++;
        return;
      }
      comData++;
      if (aproximado) aproximados++;
      duracoes.push(relativo);

      const faixa = Math.min(relativo, LIMITE_SEMESTRE_CURSO);
      porSemestreCurso[faixa] = (porSemestreCurso[faixa] || 0) + 1;
      porCalendario[sem] = (porCalendario[sem] || 0) + 1;
    });

    let acumulado = 0;
    const distribuicaoCurso = [];
    for (let s = 1; s <= LIMITE_SEMESTRE_CURSO; s++) {
      const quantidade = porSemestreCurso[s] || 0;
      acumulado += quantidade;
      distribuicaoCurso.push({
        semestre: s,
        rotulo: s === LIMITE_SEMESTRE_CURSO ? `${s}+` : `${s}º`,
        quantidade,
        percentual: comData ? arred1((quantidade / comData) * 100) : 0,
        acumulado: comData ? arred1((acumulado / comData) * 100) : 0,
      });
    }

    const distribuicaoCalendario = Object.keys(porCalendario)
      .map(Number)
      .sort((a, b) => a - b)
      .map((sem) => ({
        rotulo: rotuloSemestre(sem),
        quantidade: porCalendario[sem],
        percentual: comData ? arred1((porCalendario[sem] / comData) * 100) : 0,
      }));

    const pico = distribuicaoCurso.reduce(
      (melhor, atual) => (atual.quantidade > melhor.quantidade ? atual : melhor),
      { semestre: null, rotulo: null, quantidade: 0, percentual: 0 }
    );

    res.status(200).json({
      filtro: anoFiltro === null ? 'todas' : anoFiltro,
      anosIngresso,
      ingressantes: doFiltro.length,
      evadidos: evadidos.length,
      taxaEvasao: doFiltro.length ? arred1((evadidos.length / doFiltro.length) * 100) : 0,
      comData,
      semData,
      inconsistentes,
      aproximados,
      medianaSemestre: duracoes.length ? medianaLista(duracoes) : null,
      pico: pico.quantidade > 0 ? pico : null,
      distribuicaoCurso,
      distribuicaoCalendario,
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