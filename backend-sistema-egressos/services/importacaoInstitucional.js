const { lerCsv } = require('../utils/lerCsv');

const TAMANHO_LOTE = 2000;

// Colunas obrigatórias de cada arquivo (já normalizadas: sem acento e minúsculas).
// É por elas que o tipo do arquivo é descoberto, então a ordem do upload não importa.
const TIPOS = {
  discente: ['id_discente_mascarado', 'sexo', 'ano_ingresso', 'periodo_ingresso', 'status_atual'],
  situacao: ['ano', 'periodo', 'id_discente_mascarado', 'vinculo', 'status'],
  matricula: [
    'id_discente_mascarado', 'codigo_componente', 'nome_componente',
    'ano_matricula', 'periodo_matricula', 'status_matricula',
  ],
};

// Ordem obrigatória por causa das chaves estrangeiras: discente → situação → matrícula.
const ORDEM = ['discente', 'situacao', 'matricula'];

const TABELA = {
  discente: 'inst_discente',
  situacao: 'inst_situacao_periodo',
  matricula: 'inst_matricula_componente',
};

function detectarTipo(cabecalho) {
  return ORDEM.find((tipo) => TIPOS[tipo].every((col) => cabecalho.includes(col))) || null;
}

const inteiro = (v) => (/^\d+$/.test(v) ? Number(v) : null);
const anoValido = (n) => n !== null && n >= 1950 && n <= 2100;

// ---- validação de cada tipo: devolve { valores: [...] } ou { motivo: '...' } ----

function validarDiscente(l) {
  const id = inteiro(l.id_discente_mascarado);
  const ano = inteiro(l.ano_ingresso);
  const periodo = inteiro(l.periodo_ingresso);
  const status = l.status_atual;
  if (id === null) return { motivo: 'id_discente_mascarado inválido' };
  if (!anoValido(ano)) return { motivo: 'ano_ingresso inválido' };
  if (periodo !== 1 && periodo !== 2) return { motivo: 'periodo_ingresso deve ser 1 ou 2' };
  if (!status || status.length > 30) return { motivo: 'status_atual vazio ou grande demais' };
  const sexo = (l.sexo || '').toUpperCase();
  if (sexo.length > 20) return { motivo: 'sexo grande demais' };
  return { valores: [id, sexo || null, ano, periodo, status] };
}

function validarSituacao(l) {
  const id = inteiro(l.id_discente_mascarado);
  const ano = inteiro(l.ano);
  const periodo = inteiro(l.periodo);
  const vinculo = l.vinculo;
  const status = l.status;
  if (id === null) return { motivo: 'id_discente_mascarado inválido' };
  if (!anoValido(ano)) return { motivo: 'ano inválido' };
  if (periodo !== 1 && periodo !== 2) return { motivo: 'periodo deve ser 1 ou 2' };
  if (!vinculo || vinculo.length > 20) return { motivo: 'vínculo vazio ou inválido' };
  if (!status || status.length > 30) return { motivo: 'status vazio ou grande demais' };
  return { id, valores: [id, ano, periodo, vinculo, status] };
}

function validarMatricula(l) {
  const id = inteiro(l.id_discente_mascarado);
  const ano = inteiro(l.ano_matricula);
  const periodo = inteiro(l.periodo_matricula);
  const status = l.status_matricula;
  if (id === null) return { motivo: 'id_discente_mascarado inválido' };
  if (!l.codigo_componente || l.codigo_componente.length > 20) return { motivo: 'codigo_componente inválido' };
  if (!l.nome_componente) return { motivo: 'nome_componente vazio' };
  if (!anoValido(ano)) return { motivo: 'ano_matricula inválido' };
  if (![1, 2, 3, 4].includes(periodo)) return { motivo: 'periodo_matricula deve ser 1, 2, 3 ou 4' };
  if (!status || status.length > 40) return { motivo: 'status_matricula vazio ou grande demais' };
  // o status é gravado exatamente como veio; qualquer valor novo é aceito
  return { id, valores: [id, l.codigo_componente, l.nome_componente.slice(0, 150), ano, periodo, status] };
}

// ---- gravação ----

// Cada tipo: colunas na ordem dos valores, chave de conflito e o que atualizar se a linha
// já existir (reimportar o mesmo arquivo não duplica nada).
const GRAVACAO = {
  discente: {
    colunas: ['id_discente_mascarado', 'sexo', 'ano_ingresso', 'periodo_ingresso', 'status_atual'],
    conflito: '(id_discente_mascarado)',
    atualizar: ['sexo', 'ano_ingresso', 'periodo_ingresso', 'status_atual'],
  },
  situacao: {
    colunas: ['id_discente_mascarado', 'ano', 'periodo', 'vinculo', 'status'],
    conflito: '(id_discente_mascarado, ano, periodo)',
    atualizar: ['vinculo', 'status'],
  },
  matricula: {
    colunas: ['id_discente_mascarado', 'codigo_componente', 'ano_matricula', 'periodo_matricula',
      'status_matricula', 'nome_componente', 'ocorrencia'],
    conflito: '(id_discente_mascarado, codigo_componente, ano_matricula, periodo_matricula, status_matricula, ocorrencia)',
    atualizar: ['nome_componente'],
  },
};

// INSERT ... VALUES ($1, $2, ...), (...) ON CONFLICT ... DO UPDATE, em lotes.
async function gravarEmLotes(cliente, tipo, valores) {
  const { colunas, conflito, atualizar } = GRAVACAO[tipo];
  const n = colunas.length;
  const sufixo = ` ON CONFLICT ${conflito} DO UPDATE SET ${atualizar.map((c) => `${c} = EXCLUDED.${c}`).join(', ')}`;

  for (let i = 0; i < valores.length; i += TAMANHO_LOTE) {
    const lote = valores.slice(i, i + TAMANHO_LOTE);
    const tuplas = lote.map((_, j) => `(${colunas.map((__, k) => `$${j * n + k + 1}`).join(', ')})`);
    await cliente.query(
      `INSERT INTO ${TABELA[tipo]} (${colunas.join(', ')}) VALUES ${tuplas.join(', ')}${sufixo}`,
      lote.flat()
    );
  }
}

// Processa UM arquivo dentro da transação já aberta.
async function importarArquivo(cliente, tipo, linhas, substituir) {
  const ignoradasPorMotivo = {};
  const registrarIgnorada = (motivo) => {
    ignoradasPorMotivo[motivo] = (ignoradasPorMotivo[motivo] || 0) + 1;
  };

  // IDs que já existem em inst_discente (para respeitar a chave estrangeira)
  let idsExistentes = null;
  if (tipo !== 'discente') {
    const { rows } = await cliente.query('SELECT id_discente_mascarado AS id FROM inst_discente');
    idsExistentes = new Set(rows.map((x) => x.id));
  }

  const valores = [];
  const contadorOcorrencia = new Map(); // só para matrícula

  for (const l of linhas) {
    let r;
    if (tipo === 'discente') r = validarDiscente(l);
    else if (tipo === 'situacao') r = validarSituacao(l);
    else r = validarMatricula(l);

    if (r.motivo) { registrarIgnorada(r.motivo); continue; }

    if (idsExistentes && !idsExistentes.has(r.id)) {
      registrarIgnorada('discente não existe em discente.csv (importe-o antes)');
      continue;
    }

    if (tipo === 'matricula') {
      // Um discente pode ter linhas idênticas na mesma chave (ex.: dois INDEFERIDO).
      // A "ocorrência" numera as repetições para nenhuma linha se perder, e
      // reimportar o mesmo arquivo continua não duplicando nada.
      const [id, cod, nome, ano, per, status] = r.valores;
      const chave = `${id}|${cod}|${ano}|${per}|${status}`;
      const n = (contadorOcorrencia.get(chave) || 0) + 1;
      contadorOcorrencia.set(chave, n);
      valores.push([id, cod, ano, per, status, nome, n]);
    } else {
      valores.push(r.valores);
    }
  }

  // O Postgres recusa a mesma chave duas vezes num único INSERT ... ON CONFLICT DO UPDATE.
  // Se o CSV repetir a chave, vale a última linha (como acontecia no MySQL).
  if (tipo !== 'matricula') {
    const tamanhoChave = tipo === 'discente' ? 1 : 3;
    const porChave = new Map();
    for (const v of valores) porChave.set(v.slice(0, tamanhoChave).join('|'), v);
    for (let i = porChave.size; i < valores.length; i++) registrarIgnorada('linha repetida (vale a última)');
    valores.length = 0;
    valores.push(...porChave.values());
  }

  if (substituir && tipo !== 'discente') {
    await cliente.query(`DELETE FROM ${TABELA[tipo]}`);
  }

  await gravarEmLotes(cliente, tipo, valores);

  const avisos = Object.entries(ignoradasPorMotivo).map(([m, q]) => `${q} linha(s) ignorada(s): ${m}`);

  // Avisa (sem bloquear nada) sobre status que ainda não têm categoria na tabela de mapeamento
  if (tipo === 'matricula') {
    const { rows: sem } = await cliente.query(
      `SELECT DISTINCT m.status_matricula AS status
         FROM inst_matricula_componente m
         LEFT JOIN inst_status_matricula c ON c.status_matricula = m.status_matricula
        WHERE c.status_matricula IS NULL`
    );
    if (sem.length) {
      avisos.push(`Status gravados, mas sem categoria em inst_status_matricula: ${sem.map((x) => x.status).join(', ')}`);
    }
  }

  return {
    gravadas: valores.length,
    ignoradas: linhas.length - valores.length,
    avisos,
  };
}

// Recebe os arquivos do multer, descobre o tipo de cada um, ordena e importa tudo
// numa única transação: se qualquer coisa falhar, nada é gravado.
async function importar(db, arquivos, { usuarioId, substituir }) {
  const lidos = [];
  const tiposVistos = new Set();

  for (const arq of arquivos) {
    const { cabecalho, linhas, malformadas } = lerCsv(arq.buffer);
    const tipo = detectarTipo(cabecalho);
    if (!tipo) {
      const erro = new Error(
        `Não reconheci o arquivo "${arq.originalname}". Colunas encontradas: ${cabecalho.join(', ') || '(nenhuma)'}.`
      );
      erro.status = 400;
      throw erro;
    }
    if (tiposVistos.has(tipo)) {
      const erro = new Error(`Dois arquivos do mesmo tipo (${tipo}). Envie no máximo um de cada.`);
      erro.status = 400;
      throw erro;
    }
    tiposVistos.add(tipo);
    lidos.push({ nome: arq.originalname, tipo, linhas, malformadas });
  }

  lidos.sort((a, b) => ORDEM.indexOf(a.tipo) - ORDEM.indexOf(b.tipo));

  return db.transacao(async (cliente) => {
    const relatorio = [];

    for (const item of lidos) {
      const r = await importarArquivo(cliente, item.tipo, item.linhas, substituir);
      const ignoradas = r.ignoradas + item.malformadas;
      const avisos = [...r.avisos];
      if (item.malformadas) avisos.push(`${item.malformadas} linha(s) ignorada(s): número de colunas diferente do cabeçalho`);

      const lidas = item.linhas.length + item.malformadas;
      await cliente.query(
        `INSERT INTO inst_importacao (arquivo, tipo, linhas_lidas, linhas_inseridas, linhas_ignoradas, criado_por)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [item.nome.slice(0, 100), item.tipo, lidas, r.gravadas, ignoradas, usuarioId]
      );

      relatorio.push({
        arquivo: item.nome,
        tipo: item.tipo,
        linhas_lidas: lidas,
        linhas_gravadas: r.gravadas,
        linhas_ignoradas: ignoradas,
        avisos,
      });
    }

    return relatorio;
  });
}

module.exports = { importar };
