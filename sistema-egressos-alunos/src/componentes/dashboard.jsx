import React from 'react';
import {BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer} from  'recharts';
import { calcularPeriodoIngresso, periodoParaAnos, calcularTempoDecorrido } from '../utils/periodo';
import './dashboard.css';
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

  try {
    const resultado = JSON.parse(registro.disciplinas_reprovadas);
    if (Array.isArray(resultado)) return resultado;
  } catch (e) {
  }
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


const alunosAlemDoPrazo = alunosDash.filter((aluno) =>{
  if (!aluno.periodo_ingresso) return false;
  
  const tempoDecorrido = calcularTempoDecorrido(aluno.periodo_ingresso, periodoAtual);
  return tempoDecorrido > 6;
});

const percentualAlemDoPrazo = alunosAtivos.length > 0? (alunosAlemDoPrazo.length / alunosAtivos.length) * 100
  : 0;

//Taxa de retenção por disciplina

  const disciplinasAlvo = ['Cálculo', 'Algoritmos', 'Estrutura de Dados'];
  const periodosUnicos = [...new Set(historicoDash.map((registro) => registro.periodo))];

  const dadosPorDisciplina = disciplinasAlvo.map((disciplina) => {
    const porPeriodo = periodosUnicos.map((periodo) => {
      const quantidade = historicoDash.filter((registro) =>
        registro.periodo === periodo && getDisciplinas(registro).includes(disciplina)
      ).length;
      return { periodo, quantidade };
    });
    return { disciplina, dados: porPeriodo };
  });

return (

<div  className="container-lg my-4">
      {/* Título Principal da Página */}
      <div className="row mb-4">
        <div className="col-12">
          <h1 className="text-weight-bold text-up-03 border-bottom pb-2"> Painel de Desempenho Acadêmico</h1>
        </div>
      </div>

    <div className="br-card">
      <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Média de Integralização</h2>
            </div>
            <div className="card-content">
              <div style={{ width: '80%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mediasPorPeriodo}>
                    <XAxis dataKey="periodo" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="media" fill="#1351b4" /> {/* Azul GOV.BR */}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div >



        <div className="row mb-4">
        <div className="col-14 col-md-8 mb-4">
          <div className="br-card h-100">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Taxa de Trancamento Semestral</h2>
            </div>
            <div className="card-content">
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={mediaTrancamento}>
                    <XAxis dataKey="periodo" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="media" fill="#13b429" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>


      <div className="row mb-4">
        <div className="col-14 col-md-8 mb-4">
          <div className="br-card h-100">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Indice de Discentes Criticos</h2>
            </div>
            <div className="card-content">
              <div className="card-content card-numero">
               <span className="valor">{discentesCriticos}</span>
               <span className="legenda">alunos em situação crítica ({percentualCriticos}%)</span>
              </div>
            </div>
          </div>
        </div>



        <div className="row mb-4">
        <div className="col-14 col-md-8 mb-4">
          <div className="br-card h-100">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Indice de Alunos Alem do Prazo</h2>
            </div>
            <div className="card-content">
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[{ periodo: 'Discentes Alem do Prazo', media: percentualAlemDoPrazo }]}>
                    <XAxis dataKey="periodo" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="media" fill="#89b413" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>


 <div className="row mb-4">
        <div className="col-14 col-md-8 mb-4">
          <div className="br-card h-100">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Indice de Reprovados por Disciplina</h2>
            </div>
            <div className="card-content">
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={dadosPorDisciplina}>
                    <XAxis dataKey="periodo" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="media" fill="#89b413" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

</div>
</div>
</div>
</div>

 </div>


);
}
export default Dashboard;