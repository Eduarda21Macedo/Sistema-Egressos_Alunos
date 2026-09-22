import React from 'react';
import {BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer} from  'recharts';
import { calcularPeriodoIngresso, periodoParaAnos, calcularTempoDecorrido } from '../utils/periodo';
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

const somaDosDias = ParacadaAluno.reduce((acumulador, diasAtual) => acumulador + diasAtual.diferencaEmDias, 0);
const mediaEmDias = somaDosDias / ParacadaAluno.length;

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

//indicador para alunos criticos

const  criticos = new Set();

const historicoporAluno = historicoDash.reduce((acumulador, registroAtual) => {
    const chave = registroAtual.aluno_id;
    if (!acumulador[chave]) {
    acumulador[chave] = [];
    }
    acumulador[chave].push(registroAtual);
    return acumulador;
}, {});


function getDisciplinas(registro) {
  if (!registro.disciplinas_reprovadas) return [];
  return registro.disciplinas_reprovadas.split(',').map(d => d.trim()).filter(Boolean);
}

historicoDash.forEach((registro) =>{
 if (getDisciplinas(registro).length >= 3) {
    criticos.add(String(registro.aluno_id));
  }
});

// Condição 1: mesma disciplina reprovada em 3+ períodos diferentes

Object.entries(historicoporAluno).forEach(([alunoId,registros]) => {
const contagemDisciplinas = {};

registros.forEach((registro) => {
    const disciplinas = getDisciplinas(registro);
    disciplinas.forEach((disciplina) => {
    contagemDisciplinas[disciplina] = (contagemDisciplinas[disciplina] || 0) + 1;
    });

  });
    if (Object.values(contagemDisciplinas).some((count) => count >= 3)) {
    criticos.add(alunoId);  }
});


// Condição 2:  em 3 disciplinas diferentes em um único período

const criticonoPeriodo = historicoDash.filter((registro) => getDisciplinas(registro).length >= 3);
criticonoPeriodo.forEach((registro) => {
    criticos.add(String(registro.aluno_id));
});

const discentesCriticos = criticos.size;
const alunosAtivos= alunosDash.filter((aluno) => aluno.status === 'ativo');

const percentualCriticos = alunosAtivos.length > 0 ? Math.round((discentesCriticos / alunosAtivos.length) * 100): 0;


//Percentual de Alunos  alem do prazo


const periodoAtual = calcularPeriodoIngresso(new Date());


const alunosAlemDoPrazo = alunosDash.filter((aluno) =>
  {
  const tempoDecorrido = calcularTempoDecorrido(aluno.periodo_ingresso, periodoAtual);
  return tempoDecorrido > 6;
});

const percentualAlemDoPrazo = alunosAtivos.length > 0? (alunosAlemDoPrazo.length / alunosAtivos.length) * 100
  : 0;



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



    <h2 style={{ textAlign: 'left', fontSize: '20px' }}> Índice de Alunos Críticos:</h2>
    <div style={{
    width: '30%',
    height: 300,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid #eee',
    borderRadius: '8px'
    }}>
    <span style={{ fontSize: '54px', fontWeight: 'bold', color: '#88094f' }}>
        {discentesCriticos}
    </span>
    <span style={{ fontSize: '14px', color: '#666' }}>
        alunos em situação crítica ({percentualCriticos}%)
    </span>

    <div className="card-indicador">
  <h3>Discentes Além do Prazo</h3>
  <p>{alunosAlemPrazo.length} aluno ({percentualAlemPrazo.toFixed(1)}%)</p>
</div>


    </div>


</div>




);

}
export default Dashboard;