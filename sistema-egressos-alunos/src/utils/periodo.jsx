import { useEffect, useState } from 'react';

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

export function IndicadorIntegralizacao() {
  const [alunos, setAlunos] = useState([]);
  const [matriculas, setMatriculas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    console.log('useEffect rodou');

    Promise.all([
      fetch('/api/alunos').then((r) => r.json()),
      fetch('/api/matriculas').then((r) => r.json()),
    ])
      .then(([dadosAlunos, dadosMatriculas]) => {
        console.log('chegou:', dadosAlunos, dadosMatriculas);
        setAlunos(dadosAlunos);
        setMatriculas(dadosMatriculas);
      })
      .catch((e) => {
        console.error('Erro no fetch:', e);
        setErro(e.message);
      })
      .finally(() => setCarregando(false));
  }, []);

  if (carregando) return <p>Carregando...</p>;
  if (erro) return <p>{erro}</p>;

  return <p>{alunos.length} alunos e {matriculas.length} matrículas carregados</p>;
}