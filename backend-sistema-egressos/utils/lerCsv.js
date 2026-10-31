// Leitor de CSV simples e tolerante, feito para os arquivos exportados pelo sistema da instituição:
//  - separador "|" (detecta também ; , e tab)
//  - quebras de linha misturadas (\r\r\n, \r\n, \n) e linhas em branco no meio
//  - cabeçalho entre aspas e com acento ("vínculo")
// Não usa nenhuma biblioteca externa.

function normalizarCabecalho(texto) {
  return texto
    .replace(/^"|"$/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function limparCelula(texto) {
  return texto.trim().replace(/^"|"$/g, '').trim();
}

function detectarSeparador(linhaCabecalho) {
  const candidatos = ['|', ';', '\t', ','];
  let melhor = '|';
  let max = -1;
  for (const c of candidatos) {
    const qtd = linhaCabecalho.split(c).length - 1;
    if (qtd > max) {
      max = qtd;
      melhor = c;
    }
  }
  return melhor;
}

// Devolve { cabecalho: [...], linhas: [{coluna: valor}], malformadas: n }
function lerCsv(buffer) {
  const texto = buffer.toString('utf8').replace(/^\uFEFF/, '');
  const linhasBrutas = texto.split(/\r\n|\r|\n/).filter((l) => l.trim() !== '');

  if (linhasBrutas.length === 0) return { cabecalho: [], linhas: [], malformadas: 0 };

  const separador = detectarSeparador(linhasBrutas[0]);
  const cabecalho = linhasBrutas[0].split(separador).map(normalizarCabecalho);

  const linhas = [];
  let malformadas = 0;

  for (let i = 1; i < linhasBrutas.length; i++) {
    const celulas = linhasBrutas[i].split(separador);
    if (celulas.length !== cabecalho.length) {
      malformadas++;
      continue;
    }
    const obj = {};
    for (let j = 0; j < cabecalho.length; j++) obj[cabecalho[j]] = limparCelula(celulas[j]);
    linhas.push(obj);
  }

  return { cabecalho, linhas, malformadas };
}

module.exports = { lerCsv };
