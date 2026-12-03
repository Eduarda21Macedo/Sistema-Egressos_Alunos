const express = require('express');
const db = require('../db');
const auth = require('../middlewares/auth'); // só coordenador
const route = express.Router();

// Indicadores públicos: devolvem apenas números agregados.
// As tabelas inst_* linha a linha não são expostas.

// Matrícula "com resultado final": aprovado ou um dos 3 tipos de reprovação.
const REPROVACOES = ['REPROVADO', 'REP. FALTA', 'REPROVADO POR MÉDIA E POR FALTAS'];
const SQL_REPROVACOES = REPROVACOES.map((s) => `'${s}'`).join(', ');
const FILTRO_MATRICULA = `status_matricula IN ('APROVADO', ${SQL_REPROVACOES})`;

// Registra um GET; se der erro, loga e responde 500 sem expor detalhes do banco.
function rota(caminho, mensagemErro, executar, ...middlewares) {
  route.get(caminho, ...middlewares, async (req, res) => {
    try {
      await executar(req, res);
    } catch (erro) {
      console.error(`${mensagemErro}:`, erro);
      res.status(500).json({ erro: mensagemErro });
    }
  });
}

// Anos com matrícula (alimenta o seletor de ano do dashboard).
rota('/api/anos', 'Erro ao buscar anos', async (req, res) => {
  const linhas = await db.query(
    `SELECT DISTINCT ano_matricula AS ano
       FROM inst_matricula_componente
      WHERE ${FILTRO_MATRICULA}
      ORDER BY ano_matricula`
  );
  res.status(200).json(linhas.map((l) => l.ano));
});

// Catálogo de disciplinas (nome mais recente de cada código), usado no formulário de cadastro.
rota('/api/disciplinas', 'Erro ao buscar disciplinas', async (req, res) => {
  const linhas = await db.query(
    `SELECT codigo_componente,
            (array_agg(nome_componente ORDER BY ano_matricula DESC, periodo_matricula DESC))[1] AS nome_componente
       FROM inst_matricula_componente
      GROUP BY codigo_componente
      ORDER BY 2`
  );
  res.status(200).json(linhas);
});

// concluídos por ano (ano do 1º semestre com status CONCLUÍDO; se não houver, cai no último ano com matrícula)
rota('/egresso-institucional/por-ano', 'Erro ao buscar egressos por ano', async (req, res) => {
  const linhas = await db.query(`
    SELECT
      m.ano AS ano,
      COUNT(*) AS quantidade,
      SUM((d.sexo = 'F')::int) AS feminino,
      SUM((d.sexo = 'M')::int) AS masculino
    FROM inst_discente d
    JOIN (
      SELECT mm.id_discente_mascarado,
             COALESCE(
               (SELECT MIN(sp.ano) FROM inst_situacao_periodo sp
                 WHERE sp.id_discente_mascarado = mm.id_discente_mascarado
                   AND sp.status LIKE 'CONCLU%'),
               MAX(mm.ano_matricula)
             ) AS ano
        FROM inst_matricula_componente mm
       WHERE mm.${FILTRO_MATRICULA}
       GROUP BY mm.id_discente_mascarado
    ) m ON m.id_discente_mascarado = d.id_discente_mascarado
    WHERE d.status_atual LIKE 'CONCLU%'
    GROUP BY m.ano
    ORDER BY m.ano
  `);
  res.status(200).json(linhas);
});

rota('/api/ativos-por-ano', 'Erro ao buscar ativos por ano', async (req, res) => {
  const ano = parseInt(req.query.ano, 10);
  if (!Number.isInteger(ano)) return res.status(400).json({ erro: 'Informe o ano.' });

  const linhas = await db.query(
    `SELECT d.sexo, COUNT(DISTINCT m.id_discente_mascarado) AS quantidade
       FROM inst_matricula_componente AS m
       JOIN inst_discente AS d ON d.id_discente_mascarado = m.id_discente_mascarado
      WHERE m.ano_matricula = $1
        AND m.${FILTRO_MATRICULA}
      GROUP BY d.sexo`,
    [ano]
  );

  let masculino = 0, feminino = 0, naoInformado = 0;
  linhas.forEach((r) => {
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


// TSG: Taxa de Sucesso na Graduação, calculada por coorte de ingresso.
// GET /api/tsg?prazo=10&agrupar=ano|semestre
//  - coorte = ano de ingresso (agrupar=ano) ou semestre de ingresso (padrão, ex.: 2000.2)
//  - tsgFinal : concluídos (em qualquer época) / ingressantes da coorte
//  - tsgPrazo : concluídos em até `prazo` semestres (contando o de ingresso) / ingressantes.
//               Só existe (não é null) quando TODA a coorte já teve `prazo` semestres para concluir.
// A coorte vem de inst_discente (ano_ingresso, periodo_ingresso); o status final, de status_atual;
// o semestre de conclusão, do primeiro período CONCLUÍDO em inst_situacao_periodo.
rota('/api/tsg', 'Erro ao calcular TSG', async (req, res) => {
  const prazo = Math.min(Math.max(parseInt(req.query.prazo, 10) || 10, 1), 30);
  const porAno = req.query.agrupar === 'ano';

  // índice de semestre = ano * 2 + periodo (2000.2 -> 4002, 2001.1 -> 4003 ...)
  const linhas = await db.query(`
    SELECT
      d.ano_ingresso AS ano,
      ${porAno ? 'NULL::int' : 'd.periodo_ingresso'} AS periodo,
      COUNT(*) AS ingressantes,
      SUM((d.status_atual LIKE 'CONCLU%')::int) AS concluidos,
      SUM((d.status_atual LIKE 'CONCLU%' AND c.sem_conclusao IS NULL)::int) AS concluidos_sem_data,
      SUM((
        d.status_atual LIKE 'CONCLU%'
        AND c.sem_conclusao IS NOT NULL
        AND c.sem_conclusao - (d.ano_ingresso * 2 + d.periodo_ingresso) + 1 <= $1
      )::int) AS concluidos_no_prazo,
      SUM((d.status_atual LIKE 'ATIVO%')::int) AS ativos,
      SUM((d.status_atual = 'TRANCADO')::int) AS trancados,
      SUM((d.status_atual IN ('CANCELADO', 'DESLIGADO', 'EXCLUÍDO'))::int) AS evadidos,
      SUM((d.status_atual = 'DESCONHECIDO')::int) AS desconhecidos,
      (MAX(d.ano_ingresso * 2 + d.periodo_ingresso) + $1 - 1 <= r.sem_max) AS prazo_completo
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
    GROUP BY d.ano_ingresso${porAno ? '' : ', d.periodo_ingresso'}, r.sem_max
    ORDER BY ano, periodo
  `, [prazo]);

  const coortes = linhas.map((l) => {
    const ingressantes = Number(l.ingressantes);
    const concluidos = Number(l.concluidos);
    const concluidosNoPrazo = Number(l.concluidos_no_prazo);
    const prazoCompleto = l.prazo_completo === true;
    const periodo = porAno ? null : Number(l.periodo);
    const pct = (n) => (ingressantes ? Number(((n / ingressantes) * 100).toFixed(1)) : 0);

    return {
      ano: Number(l.ano),
      periodo,
      rotulo: porAno ? `${l.ano}` : `${l.ano}.${periodo}`,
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

  res.status(200).json({ prazo, agrupar: porAno ? 'ano' : 'semestre', coortes });
});


// Discentes além do prazo, com base em inst_discente e inst_situacao_periodo.
// GET /api/alem-do-prazo?prazo=10&semestres=10&ano=2026&periodo=1&trancados=1
//  - prazo      : prazo máximo do PPC em semestres (padrão 12). Além do prazo = (semestres decorridos desde o ingresso - semestres TRANCADOS) > prazo (art. 125 §5º)
//  - semestres  : limite de semestres efetivamente cursados (status ATIVO) (padrão = prazo)
//  - ano/periodo: semestre de referência. Só `ano` => último período existente daquele ano. Nada => último semestre existente
//  - trancados  : 1 para contar TRANCADO como discente do curso (padrão 0: só ATIVO*)
// Retorna o total e o detalhamento por ano de ingresso.
rota('/api/alem-do-prazo', 'Erro ao calcular discentes além do prazo', async (req, res) => {
  const limitar = (n, padrao) => Math.min(Math.max(parseInt(n, 10) || padrao, 1), 30);
  const prazo = limitar(req.query.prazo, 12);
  const semestres = limitar(req.query.semestres, prazo);
  const incluirTrancados = req.query.trancados === '1';

  const anoRef = parseInt(req.query.ano, 10);
  const periodoRef = parseInt(req.query.periodo, 10);
  const temReferencia = Number.isInteger(anoRef) && (periodoRef === 1 || periodoRef === 2);
  const soAno = Number.isInteger(anoRef) && !temReferencia;

  // semestre de referência: informado, ou o mais recente da situação por período (só períodos 1 e 2)
  // ($1 = prazo e $2 = semestres; a referência usa $3 e $4)
  const sqlReferencia = temReferencia
    ? 'SELECT $3::int AS ano, $4::int AS periodo'
    : soAno
    ? `SELECT ano, MAX(periodo) AS periodo
         FROM inst_situacao_periodo
        WHERE ano = $3 AND periodo IN (1, 2)
        GROUP BY ano`
    : `SELECT ano, periodo
         FROM inst_situacao_periodo
        WHERE periodo IN (1, 2)
        ORDER BY ano DESC, periodo DESC
        LIMIT 1`;
  const paramsReferencia = temReferencia ? [anoRef, periodoRef] : soAno ? [anoRef] : [];

  const filtroStatus = incluirTrancados
    ? "(s.status LIKE 'ATIVO%' OR s.status = 'TRANCADO')"
    : "s.status LIKE 'ATIVO%'";

  // índice de semestre = ano * 2 + periodo; o semestre de ingresso conta como o 1º.
  // efetivos = semestres decorridos - semestres trancados (entre o ingresso e a referência)
  const linhas = await db.query(`
    SELECT
      x.ano_ingresso AS ano_ingresso,
      x.ano_ref AS ano_ref,
      x.periodo_ref AS periodo_ref,
      COUNT(*) AS ativos,
      SUM((x.efetivos > $1)::int) AS alem_prazo,
      SUM((x.sem_cursados > $2)::int) AS acima_semestres
    FROM (
      SELECT
        d.ano_ingresso AS ano_ingresso,
        r.ano AS ano_ref,
        r.periodo AS periodo_ref,
        (r.ano * 2 + r.periodo) - (d.ano_ingresso * 2 + d.periodo_ingresso) + 1
          - (SELECT COUNT(DISTINCT t.ano * 2 + t.periodo)
               FROM inst_situacao_periodo t
              WHERE t.id_discente_mascarado = d.id_discente_mascarado
                AND t.status = 'TRANCADO'
                AND t.periodo IN (1, 2)
                AND t.ano * 2 + t.periodo >= d.ano_ingresso * 2 + d.periodo_ingresso
                AND t.ano * 2 + t.periodo <= r.ano * 2 + r.periodo) AS efetivos,
        COALESCE(c.sem_cursados, 0) AS sem_cursados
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
    ) x
    GROUP BY x.ano_ingresso, x.ano_ref, x.periodo_ref
    ORDER BY x.ano_ingresso
  `, [prazo, semestres, ...paramsReferencia]);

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


// ---------- helpers de semestre ----------
// índice de semestre = ano * 2 + periodo (2000.2 -> 4002, 2001.1 -> 4003 ...)
const indiceParaAno = (i) => Math.floor((i - 1) / 2);
const indiceParaPeriodo = (i) => i - indiceParaAno(i) * 2;
const indiceParaRotulo = (i) => `${indiceParaAno(i)}.${indiceParaPeriodo(i)}`;

const arred1 = (n) => Number(n.toFixed(1));
const media = (v) => v.reduce((s, x) => s + x, 0) / v.length;
const mediana = (v) => {
  const o = [...v].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
};

// Tempo de conclusão por coorte de ingresso.
// GET /api/tempo-conclusao?agrupar=ano|semestre&prazo=12
//  - semestres até concluir = semestre da conclusão - semestre de ingresso + 1 (mesmo semestre = 1)
//  - o semestre de conclusão é o primeiro período CONCLUÍDO em inst_situacao_periodo
//  - só entram concluintes com data; coorte completa = todos já tiveram `prazo` semestres para concluir
//  - "geral" considera apenas coortes completas (as incompletas só têm quem concluiu rápido e viciariam a média)
rota('/api/tempo-conclusao', 'Erro ao calcular tempo de conclusão', async (req, res) => {
  const prazo = Math.min(Math.max(parseInt(req.query.prazo, 10) || 12, 1), 30);
  const porSemestre = req.query.agrupar === 'semestre';

  const linhas = await db.query(`
    SELECT
      d.ano_ingresso AS ano,
      d.periodo_ingresso AS periodo,
      (d.status_atual LIKE 'CONCLU%') AS concluido,
      c.sem_conclusao AS sem_conclusao,
      r.sem_max AS sem_max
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
  `);

  const grupos = new Map();
  linhas.forEach((l) => {
    const ano = Number(l.ano);
    const periodo = Number(l.periodo);
    const idxIngresso = ano * 2 + periodo;
    const rotulo = porSemestre ? `${ano}.${periodo}` : `${ano}`;

    if (!grupos.has(rotulo)) {
      grupos.set(rotulo, { rotulo, ano, periodo: porSemestre ? periodo : null, ingressantes: 0, maxIngresso: 0, semestres: [], semMax: Number(l.sem_max) });
    }
    const g = grupos.get(rotulo);
    g.ingressantes++;
    g.maxIngresso = Math.max(g.maxIngresso, idxIngresso);

    if (l.concluido === true && l.sem_conclusao !== null) {
      const semestres = Number(l.sem_conclusao) - idxIngresso + 1;
      if (semestres >= 1) g.semestres.push(semestres); // ignora datas inconsistentes
    }
  });

  const coortes = [...grupos.values()]
    .sort((a, b) => a.ano - b.ano || (a.periodo || 0) - (b.periodo || 0))
    .map((g) => {
      const tem = g.semestres.length > 0;
      return {
        rotulo: g.rotulo,
        ano: g.ano,
        periodo: g.periodo,
        ingressantes: g.ingressantes,
        concluidosComData: g.semestres.length,
        mediaSemestres: tem ? arred1(media(g.semestres)) : null,
        medianaSemestres: tem ? mediana(g.semestres) : null,
        prazoCompleto: g.maxIngresso + prazo - 1 <= g.semMax,
        _semestres: g.semestres,
      };
    });

  const todos = coortes.filter((c) => c.prazoCompleto).flatMap((c) => c._semestres);
  const geral = todos.length
    ? {
        concluidosComData: todos.length,
        mediaSemestres: arred1(media(todos)),
        mediaAnos: arred1(media(todos) / 2),
        medianaSemestres: mediana(todos),
      }
    : null;

  res.status(200).json({
    prazo,
    agrupar: porSemestre ? 'semestre' : 'ano',
    coortes: coortes.map(({ _semestres, ...resto }) => resto),
    geral,
  });
});


// Evasão: em que semestre o aluno sai.
// GET /api/evasao?ingresso=todas|<ano>
//  - evadido = status_atual CANCELADO, DESLIGADO ou EXCLUÍDO
//  - semestre da evasão = semestre SEGUINTE ao último com matrícula com resultado final
//    (aprovado/reprovado) em inst_matricula_componente. O status em inst_situacao_periodo
//    não serve: "ATIVO" segue, em mediana, 3 semestres após a última disciplina cursada.
//  - sem nenhuma matrícula com resultado: fica fora do gráfico (conta em "semData")
//  - evasão anterior ao ingresso fica fora do gráfico (conta em "inconsistentes")
//  - distribuicaoCurso: 1º, 2º, ... semestre do curso; distribuicaoCalendario: 2019.1, 2019.2, ...
rota('/api/evasao', 'Erro ao calcular evasão', async (req, res) => {
  const filtroAno = req.query.ingresso && req.query.ingresso !== 'todas' ? Number(req.query.ingresso) : null;

  const linhas = await db.query(`
    SELECT
      d.ano_ingresso AS ano,
      d.periodo_ingresso AS periodo,
      (d.status_atual IN ('CANCELADO', 'DESLIGADO', 'EXCLUÍDO')) AS evadido,
      s.sem_ultimo AS sem_ultimo
    FROM inst_discente d
    LEFT JOIN (
      SELECT id_discente_mascarado,
             MAX(ano_matricula * 2 + periodo_matricula) AS sem_ultimo
        FROM inst_matricula_componente
       WHERE ${FILTRO_MATRICULA}
       GROUP BY id_discente_mascarado
    ) s ON s.id_discente_mascarado = d.id_discente_mascarado
  `);

  const anosIngresso = [...new Set(linhas.map((l) => Number(l.ano)))].sort((a, b) => a - b);
  const doFiltro = filtroAno === null || Number.isNaN(filtroAno)
    ? linhas
    : linhas.filter((l) => Number(l.ano) === filtroAno);

  let evadidos = 0, aproximados = 0 /* legado: sempre 0 */, semData = 0, inconsistentes = 0;
  const porCurso = new Map();      // nº do semestre do curso -> quantidade
  const porCalendario = new Map(); // índice de semestre -> quantidade
  const semestresCurso = [];

  doFiltro.forEach((l) => {
    if (l.evadido !== true) return;
    evadidos++;

    if (l.sem_ultimo === null) { semData++; return; }
    const idxEvasao = Number(l.sem_ultimo) + 1; // semestre seguinte ao último cursado

    const semCurso = idxEvasao - (Number(l.ano) * 2 + Number(l.periodo)) + 1;
    if (semCurso < 1) { inconsistentes++; return; }

    semestresCurso.push(semCurso);
    porCurso.set(semCurso, (porCurso.get(semCurso) || 0) + 1);
    porCalendario.set(idxEvasao, (porCalendario.get(idxEvasao) || 0) + 1);
  });

  const comData = semestresCurso.length;
  const pct = (n) => (comData ? Number(((n / comData) * 100).toFixed(1)) : 0);

  // preenche semestres sem evasão com zero, para o gráfico ficar contínuo
  const distribuir = (mapa, rotular) => {
    if (mapa.size === 0) return [];
    const chaves = [...mapa.keys()];
    const lista = [];
    for (let k = Math.min(...chaves); k <= Math.max(...chaves); k++) {
      const quantidade = mapa.get(k) || 0;
      lista.push({ rotulo: rotular(k), quantidade, percentual: pct(quantidade) });
    }
    return lista;
  };

  const distribuicaoCurso = distribuir(porCurso, (k) => `${k}º`);
  const distribuicaoCalendario = distribuir(porCalendario, indiceParaRotulo);

  let pico = null;
  if (comData) {
    const [semPico, qtdPico] = [...porCurso.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
    pico = { semestre: semPico, rotulo: `${semPico}º`, quantidade: qtdPico, percentual: pct(qtdPico) };
  }

  res.status(200).json({
    anosIngresso,
    ingresso: filtroAno === null || Number.isNaN(filtroAno) ? 'todas' : filtroAno,
    ingressantes: doFiltro.length,
    evadidos,
    taxaEvasao: doFiltro.length ? Number(((evadidos / doFiltro.length) * 100).toFixed(1)) : 0,
    comData,
    aproximados,
    semData,
    inconsistentes,
    pico,
    medianaSemestre: comData ? mediana(semestresCurso) : null,
    distribuicaoCurso,
    distribuicaoCalendario,
  });
});


// Taxa de reprovação por componente (agrupada por código).
// GET /api/taxa-reprovacao?ano=2025&periodo=1&min=5&limit=10
//  taxa = reprovações (3 tipos) / matrículas com resultado (aprovado + 3 tipos de reprovação)
//  min = mínimo de matrículas para o componente entrar (evita 1/1 = 100%)
rota('/api/taxa-reprovacao', 'Erro ao calcular taxa de reprovação', async (req, res) => {
  const ano = parseInt(req.query.ano, 10);
  const periodo = parseInt(req.query.periodo, 10);
  const min = Math.max(parseInt(req.query.min, 10) || 5, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 100);
  const filtros = [];
  const params = [];
  if (Number.isInteger(ano)) { params.push(ano); filtros.push(`AND ano_matricula = $${params.length}`); }
  if (periodo === 1 || periodo === 2) { params.push(periodo); filtros.push(`AND periodo_matricula = $${params.length}`); }
  params.push(min);

  const linhas = await db.query(`
    SELECT codigo_componente AS codigo,
           (array_agg(nome_componente ORDER BY ano_matricula DESC, periodo_matricula DESC))[1] AS nome,
           COUNT(*) AS matriculas,
           SUM((status_matricula IN (${SQL_REPROVACOES}))::int) AS reprovacoes
      FROM inst_matricula_componente
     WHERE ${FILTRO_MATRICULA} ${filtros.join(' ')}
     GROUP BY codigo_componente
    HAVING COUNT(*) >= $${params.length}
  `, params);

  const lista = linhas
    .map((l) => {
      const matriculas = Number(l.matriculas);
      const reprovacoes = Number(l.reprovacoes);
      return { codigo: l.codigo, nome: l.nome, matriculas, reprovacoes, taxa: arred1((reprovacoes / matriculas) * 100) };
    })
    .sort((a, b) => b.taxa - a.taxa || b.reprovacoes - a.reprovacoes)
    .slice(0, limit);
  res.status(200).json({ ano: Number.isInteger(ano) ? ano : null, min, componentes: lista });
});


// Desempenho de UM componente ao longo do tempo.
// GET /api/taxa-reprovacao-historico?codigo=COMP0123&agrupar=ano|semestre
//  taxa = reprovações (3 tipos) / matrículas com resultado, por ano ou por semestre
rota('/api/taxa-reprovacao-historico', 'Erro ao buscar histórico do componente', async (req, res) => {
  const codigo = String(req.query.codigo || '').trim();
  if (!codigo) return res.status(400).json({ erro: 'Informe o código do componente' });
  const porAno = req.query.agrupar !== 'semestre';

  const linhas = await db.query(`
    SELECT ano_matricula AS ano,
           ${porAno ? 'NULL::int' : 'periodo_matricula'} AS periodo,
           COUNT(*) AS matriculas,
           SUM((status_matricula IN (${SQL_REPROVACOES}))::int) AS reprovacoes
      FROM inst_matricula_componente
     WHERE codigo_componente = $1 AND ${FILTRO_MATRICULA}
     GROUP BY ano_matricula${porAno ? '' : ', periodo_matricula'}
     ORDER BY ano_matricula${porAno ? '' : ', periodo_matricula'}
  `, [codigo]);

  const pontos = linhas.map((l) => {
    const matriculas = Number(l.matriculas);
    const reprovacoes = Number(l.reprovacoes);
    return {
      ano: Number(l.ano),
      periodo: porAno ? null : Number(l.periodo),
      rotulo: porAno ? `${l.ano}` : `${l.ano}.${l.periodo}`,
      matriculas,
      reprovacoes,
      taxa: arred1((reprovacoes / matriculas) * 100),
    };
  });
  res.status(200).json({ codigo, agrupar: porAno ? 'ano' : 'semestre', pontos });
});


// Taxa de trancamento = trancados / discentes em permanência (ATIVO* + TRANCADO) no semestre.
// GET /api/taxa-trancamento?ano=2025   (sem ano: todos os semestres)
rota('/api/taxa-trancamento', 'Erro ao calcular taxa de trancamento', async (req, res) => {
  const ano = parseInt(req.query.ano, 10);
  const temAno = Number.isInteger(ano);
  const linhas = await db.query(`
    SELECT ano, periodo,
           COUNT(DISTINCT CASE WHEN status = 'TRANCADO' THEN id_discente_mascarado END) AS trancados,
           COUNT(DISTINCT id_discente_mascarado) AS permanencia
      FROM inst_situacao_periodo
     WHERE (status LIKE 'ATIVO%' OR status = 'TRANCADO')
       AND periodo IN (1, 2)
       ${temAno ? 'AND ano = $1' : ''}
     GROUP BY ano, periodo
     ORDER BY ano, periodo
  `, temAno ? [ano] : []);

  const semestres = linhas.map((l) => {
    const trancados = Number(l.trancados);
    const permanencia = Number(l.permanencia);
    return {
      ano: Number(l.ano),
      periodo: Number(l.periodo),
      rotulo: `${l.ano}.${l.periodo}`,
      trancados,
      permanencia,
      taxa: permanencia ? arred1((trancados / permanencia) * 100) : 0,
    };
  });
  res.status(200).json({ ano: temAno ? ano : null, semestres });
});


// Discentes em situação de risco.
//  - crítico (art. 127): 3+ reprovações no mesmo componente, OU reprovação em todos os
//    componentes de algum semestre
//  - alerta: não é crítico e tem 2 reprovações no mesmo componente
//  - sem ano: todo o histórico; por padrão só discentes com status_atual ATIVO*
//    (todos=1 inclui qualquer status)
//  - com ano: a foto daquele ano — discentes que cursaram alguma disciplina no ano,
//    avaliados com as matrículas até o fim dele (o status atual não importa)
async function calcularRisco({ soAtivos, ano }) {
  const temAno = Number.isInteger(ano);
  const linhas = await db.query(`
    SELECT m.id_discente_mascarado AS id, m.codigo_componente AS codigo,
           m.ano_matricula AS ano, m.periodo_matricula AS periodo,
           (m.status_matricula IN (${SQL_REPROVACOES})) AS reprovado
      FROM inst_matricula_componente m
      JOIN inst_discente d ON d.id_discente_mascarado = m.id_discente_mascarado
     WHERE m.${FILTRO_MATRICULA}
       ${temAno
         ? `AND m.ano_matricula <= $1
            AND m.id_discente_mascarado IN (
                  SELECT id_discente_mascarado FROM inst_matricula_componente
                   WHERE ano_matricula = $1 AND ${FILTRO_MATRICULA})`
         : soAtivos ? "AND d.status_atual LIKE 'ATIVO%'" : ''}
  `, temAno ? [ano] : []);

  const alunos = new Map();
  linhas.forEach((l) => {
    if (!alunos.has(l.id)) alunos.set(l.id, { comp: new Map(), sem: new Map() });
    const a = alunos.get(l.id);
    const rep = l.reprovado === true;
    if (rep) a.comp.set(l.codigo, (a.comp.get(l.codigo) || 0) + 1);
    const k = Number(l.ano) * 2 + Number(l.periodo);
    const s = a.sem.get(k) || { total: 0, reprov: 0 };
    s.total++;
    if (rep) s.reprov++;
    a.sem.set(k, s);
  });

  const criticos = [];
  const alertas = [];
  alunos.forEach((a, id) => {
    const motivos = [];
    // ordem fixa: componentes em ordem alfabética, semestres em ordem cronológica
    const tres = [...a.comp].filter(([, n]) => n >= 3).map(([c]) => c).sort();
    if (tres.length) motivos.push({ tipo: 'TRES_REPROVACOES_MESMO_COMPONENTE', componentes: tres });
    const todosReprov = [...a.sem]
      .filter(([, s]) => s.total > 0 && s.reprov === s.total)
      .map(([k]) => k)
      .sort((x, y) => x - y)
      .map(indiceParaRotulo);
    if (todosReprov.length) motivos.push({ tipo: 'REPROVADO_EM_TODOS_NO_SEMESTRE', semestres: todosReprov });
    if (motivos.length) return criticos.push({ id, motivos });
    const duas = [...a.comp].filter(([, n]) => n === 2).map(([c]) => c).sort();
    if (duas.length) alertas.push({ id, motivos: [{ tipo: 'DUAS_REPROVACOES_MESMO_COMPONENTE', componentes: duas }] });
  });

  const porId = (x, y) => x.id - y.id;
  criticos.sort(porId);
  alertas.sort(porId);
  return { ano: temAno ? ano : null, totalCriticos: criticos.length, totalAlertas: alertas.length, criticos, alertas };
}

// O cálculo lê todas as matrículas; como os dados só mudam numa importação,
// o resultado fica guardado em memória até a próxima (ou por 1 hora, por garantia).
const cacheRisco = new Map();
const VALIDADE_CACHE_MS = 60 * 60 * 1000;

// Lê ?ano= e ?todos=1 da requisição.
function filtroRisco(query) {
  const ano = parseInt(query.ano, 10);
  return Number.isInteger(ano) ? { ano } : { soAtivos: query.todos !== '1' };
}

function riscoEmCache(filtro) {
  const chave = filtro.ano !== undefined ? `ano:${filtro.ano}` : `ativos:${filtro.soAtivos}`;
  const guardado = cacheRisco.get(chave);
  if (guardado && Date.now() - guardado.em < VALIDADE_CACHE_MS) return guardado.promessa;
  const promessa = calcularRisco(filtro);
  cacheRisco.set(chave, { promessa, em: Date.now() });
  promessa.catch(() => cacheRisco.delete(chave)); // erro não fica guardado
  return promessa;
}

// Chamado depois de cada importação bem-sucedida.
function limparCacheIndicadores() {
  cacheRisco.clear();
}

// Público: só os totais.
// GET /api/discentes-risco?ano=2025   ou   ?todos=1
rota('/api/discentes-risco', 'Erro ao calcular discentes em risco', async (req, res) => {
  const { ano, totalCriticos, totalAlertas } = await riscoEmCache(filtroRisco(req.query));
  res.status(200).json(ano === null ? { totalCriticos, totalAlertas } : { ano, totalCriticos, totalAlertas });
});

// Coordenador: lista por discente (id mascarado) e motivos.
// GET /api/discentes-risco/detalhe?ano=2025   ou   ?todos=1
rota('/api/discentes-risco/detalhe', 'Erro ao calcular discentes em risco', async (req, res) => {
  const { ano, ...resultado } = await riscoEmCache(filtroRisco(req.query));
  res.status(200).json(ano === null ? resultado : { ano, ...resultado });
}, auth);


// Indicadores de egressos, a partir do cadastro feito na plataforma.
// Só entram egressos já VALIDADOS pela coordenação.
rota('/api/egressos-indicadores', 'Erro ao calcular indicadores de egressos', async (req, res) => {
  const [l] = await db.query(`
    SELECT COUNT(*) AS total,
           COUNT(*) FILTER (WHERE e.status_empregabilidade) AS empregados,
           COUNT(*) FILTER (WHERE NOT e.status_empregabilidade) AS desempregados,
           COUNT(*) FILTER (WHERE e.status_empregabilidade AND e.cargo_alinhado_area) AS alinhados,
           COUNT(*) FILTER (WHERE e.status_empregabilidade AND e.modalidade = 'REMOTO') AS remotos,
           COUNT(*) FILTER (WHERE e.status_empregabilidade AND e.localizacao = 'INTERNACIONAL') AS internacionais
      FROM egresso e
      JOIN aluno a ON a.id = e.aluno_id
     WHERE a.validacao = 'VALIDADO'
  `);
  const pct = (n, total) => (total ? arred1((n / total) * 100) : 0);
  res.status(200).json({
    ...l,
    percentualDesempregados: pct(l.desempregados, l.total),
    percentualAlinhados: pct(l.alinhados, l.empregados),
  });
});

module.exports = route;
module.exports.limparCacheIndicadores = limparCacheIndicadores;
