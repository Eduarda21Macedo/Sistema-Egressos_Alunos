export function calcularPeriodoIngresso(dataIngresso) {
  const data = new Date(dataIngresso);
  const mes = data.getMonth() + 1;
  const ano = data.getFullYear();

  if (mes >= 2 && mes <= 7) {
    return `${ano}.1`;
  } else if (mes >= 8 && mes <= 12) {
    return `${ano}.2`;
  } else {
    return `${ano - 1}.2`;
  }
}

export function periodoParaAnos(periodo) {
  const [anoStr, semestreStr] = periodo.split('.');
  const ano = Number(anoStr);
  const semestre = Number(semestreStr);
  return ano + (semestre - 1) * 0.5;
}

export function calcularTempoDecorrido(periodoIngresso, periodoAtual) {
  return periodoParaAnos(periodoAtual) - periodoParaAnos(periodoIngresso);
}