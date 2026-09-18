import React from 'react';
import {BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer} from  'recharts';
function Dashboard({ alunosDash,historicoDash }) {


const alunosFormados = alunosDash.filter((aluno) => aluno.status === 'formado');
const ParacadaAluno = alunosFormados.map((aluno) => {
    console.log(alunosFormados);
    const ingresso = new Date(aluno.dataIngresso);
    const anoIngresso = ingresso.getFullYear();
    const conclusao = new Date(aluno.dataConclusao);
    const diferencaEmMs =  conclusao - ingresso;
    const diferencaEmDias = diferencaEmMs / (1000 * 60 * 60 * 24);
    const mes = ingresso.getMonth() + 1;
    const semestre = mes <= 6 ? '1' : '2';
    const periodoIngresso = anoIngresso + '.' + semestre;
    return { ...aluno, diferencaEmDias, anoIngresso, periodoIngresso };
});

//acumula os alunos por período de ingresso e calcula a média de integralização para cada período

const grupos = ParacadaAluno.reduce((acumulador, alunoAtual) => {
  const chave = alunoAtual.periodoIngresso;
  if (!acumulador[chave]) {
    acumulador[chave] = [];
  }
  acumulador[chave].push(alunoAtual.diferencaEmDias);
  return acumulador;
}, {});

//fazendo o agrupamento de medias por periodo 

const mediasPorPeriodo = Object.keys(grupos).map((periodo) => {
  const listaDeDias = grupos[periodo];
  const soma = listaDeDias.reduce((acumulador, dias) => acumulador + dias, 0);
  const media = soma / listaDeDias.length;
  return { periodo, media };
});

//fazendo a taxa de trancamento semestral para avaliar quais fatores podem indicar para o trancamento

const alunosTrancaram = historicoDash.filter((registro) => registro.trancou === 1);
const taxaTrancamento = alunosTrancaram.reduce((acumulador, registroAtual) => {
  const chave = registroAtual.periodo;
  if (!acumulador[chave]) {
    acumulador[chave] = 0;
  }
  acumulador[chave]++;
    
  return acumulador;
}, {});

const mediaTrancamento = Object.keys(taxaTrancamento).map((periodo) => {
  const quantidade = taxaTrancamento[periodo];
  return { periodo, quantidade };
});

const somaDosDias = ParacadaAluno.reduce((acumulador, diasAtual) => acumulador + diasAtual.diferencaEmDias, 0);
const mediaEmDias = somaDosDias / ParacadaAluno.length;
return (
<div>
    
    <h2 style = {{ textAlign: 'left', fontSize: '20px'}}> Media de Integralização:</h2>
    <ResponsiveContainer width="30%" height={300}>
    <BarChart data={mediasPorPeriodo}>
        <XAxis dataKey="periodo" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="media" fill="#a95038" />
    </BarChart>
    </ResponsiveContainer>
    <h2 style = {{ textAlign: 'left', fontSize: '20px'}}> Taxa de Trancamento Semestral:</h2>
    <ResponsiveContainer width="30%" height={300}>
    <BarChart data={mediaTrancamento}>
        <XAxis dataKey="periodo" />
        <YAxis />
        <Tooltip />
        <Bar dataKey="quantidade" fill="#88094f" />
    </BarChart>
    </ResponsiveContainer>


</div>




);

}
export default Dashboard;