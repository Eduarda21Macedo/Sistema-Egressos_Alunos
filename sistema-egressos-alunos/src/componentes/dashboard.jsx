import React, { useState } from 'react';
import {BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer} from  'recharts';
import { calcularPeriodoIngresso, periodoParaAnos, calcularTempoDecorrido } from '../utils/periodo';
import './dashboard.css';
function Dashboard({ alunosDash,historicoDash, dadosInstitucionaisDash,egressoDash }) {

//Para indicadores de Alunos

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

const reprovacoesInstitucional = dadosInstitucionaisDash.filter(
  (item) => item.status_matricula === 'REPROVADO'
);

const contagemPorAnoDisciplina = reprovacoesInstitucional.reduce((acumulador, item) => {
  const chave = `${item.ano_matricula}-${item.nome_componente}`;
  if (!acumulador[chave]) {
    acumulador[chave] = { ano: item.ano_matricula, disciplina: item.nome_componente, quantidade: 0 };
  }
  acumulador[chave].quantidade++;
  return acumulador;
}, {});

const listaContagem = Object.values(contagemPorAnoDisciplina);
const anosUnicos = [...new Set(listaContagem.map((item) => item.ano))];

const topDisciplinasPorAno = anosUnicos.map((ano) => {
  const doAno = listaContagem.filter((item) => item.ano === ano);
  const top5 = doAno.sort((a, b) => b.quantidade - a.quantidade).slice(0, 5);
  return { ano, disciplinas: top5 };
});

const [anoSelecionado, setAnoSelecionado] = useState(anosUnicos[0] || null);

const disciplinasDoAnoSelecionado = topDisciplinasPorAno.find(
  (item) => item.ano === anoSelecionado
)?.disciplinas || [];



//Para indicadores de Egressos
//1- Media de Entrada no Mercado de Trabalho

const egressosEmpregados = egressoDash.filter((egresso) => egresso.status === 'empregado');
const ParacadaEgresso = egressosEmpregados.map((egresso) => {
  const ingressoEgresso = new Date(egresso.dataIngresso);
  const anoIngressoEgresso = ingressoEgresso.getFullYear();
  const conclusaoEgresso = new Date(egresso.dataConclusao);
  const diferencaEmMsEgresso = ingressoEgresso - conclusaoEgresso; // atenção à ordem, ver nota abaixo
  const diferencaEmDiasEgresso = diferencaEmMsEgresso / (1000 * 60 * 60 * 24);
  const mes = ingressoEgresso.getMonth() + 1;
  const semestre = mes <= 6 ? '1' : '2';
  const periodoIngresso = anoIngressoEgresso + '.' + semestre;
  return { ...egresso, diferencaEmDiasEgresso, anoIngressoEgresso, periodoIngresso };
});

const somaDosDiasEgresso = ParacadaEgresso.reduce((acumulador, item) => acumulador + item.diferencaEmDiasEgresso, 0);
const mediaEmDiasEgresso = ParacadaEgresso.length > 0 ? somaDosDiasEgresso / ParacadaEgresso.length : 0;
const mediaEmMesesEgresso = mediaEmDiasEgresso / 30;


//Taxa de Evasão por Empregabilidade



const egressosDesempregados = egressoDash.filter((egresso) => egresso.status === 'desempregado');

const taxaEvasaoEmpregabilidade = egressoDash.length > 0
  ? (egressosDesempregados.length / egressoDash.length) * 100
  : 0;



//Taxa de Trabalhos internacionais e nacionais

const contagemModalidadeLocalizacao = egressosEmpregados.reduce((acumulador, egresso) => {
  const modalidade = egresso.modalidade || 'não informado';
  const localizacao = egresso.localizacao || 'não informado';
  const chave = `${modalidade} ${localizacao}`;
  acumulador[chave] = (acumulador[chave] || 0) + 1;
  return acumulador;
}, {});

const dadosModalidadeLocalizacao = Object.keys(contagemModalidadeLocalizacao).map((combinacao) => ({
  combinacao,
  quantidade: contagemModalidadeLocalizacao[combinacao]
}));



// Alinhamento do Cargo

const egressosAlinhados = egressosEmpregados.filter(
  (egresso) => egresso.cargo_alinhado_area === 'Sim'
);

const percentualAlinhado = egressosEmpregados.length > 0
  ? (egressosAlinhados.length / egressosEmpregados.length) * 100
  : 0;

return (
  <div className="container-lg my-4">
    <div className="row mb-4">
      <div className="col-12">
        <h1 className="text-weight-bold text-up-03 border-bottom pb-2">Painel de Desempenho Acadêmico</h1>
      </div>
    </div>

    <div className="dashboard-layout">

      {/* COLUNA PRINCIPAL: gráficos grandes, empilhados */}
      <div className="dashboard-main">

        <div className="br-card">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Média de Integralização</h2>
          </div>
          <div className="card-content">
            <div className="grafico-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mediasPorPeriodo}>
                  <XAxis dataKey="periodo" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="media" fill="#1351b4" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="br-card">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Taxa de Trancamento Semestral</h2>
          </div>
          <div className="card-content">
            <div className="grafico-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={mediaTrancamento}>
                  <XAxis dataKey="periodo" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="quantidade" fill="#13b429" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="br-card">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Disciplinas Mais Reprovadas</h2>
            <select
              className="br-select"
              value={anoSelecionado || ''}
              onChange={(e) => setAnoSelecionado(Number(e.target.value))}
              style={{ marginTop: '8px', padding: '6px', maxWidth: '150px' }}
            >
              {anosUnicos.map((ano) => (
                <option key={ano} value={ano}>
                  {ano}
                </option>
              ))}
            </select>
          </div>
          <div className="card-content">
            <div className="grafico-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={disciplinasDoAnoSelecionado}>
                  <XAxis dataKey="disciplina" angle={-15} textAnchor="end" height={60} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="quantidade" fill="#88094f" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

      </div>

      {/* SIDEBAR: cards numéricos pequenos, empilhados */}
      <div className="dashboard-sidebar">

        <div className="br-card card-compacto">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Índice de Discentes Críticos</h2>
          </div>
          <div className="card-content card-numero">
            <span className="valor">{discentesCriticos}</span>
            <span className="legenda">alunos em situação crítica ({percentualCriticos}%)</span>
          </div>
        </div>

        <div className="br-card card-compacto">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Discentes Além do Prazo</h2>
          </div>
          <div className="card-content card-numero">
            <span className="valor">{alunosAlemDoPrazo.length}</span>
            <span className="legenda">alunos além do prazo ({percentualAlemDoPrazo.toFixed(1)}%)</span>
          </div>
        </div>

        <div className="br-card card-compacto">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Tempo Médio para Inserção no Mercado</h2>
          </div>
          <div className="card-content card-numero">
            <span className="valor">{mediaEmMesesEgresso.toFixed(1)}</span>
            <span className="legenda">meses, em média, até o primeiro emprego</span>
          </div>
        </div>

        <div className="br-card card-compacto">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Taxa de Evasão por Empregabilidade</h2>
          </div>
          <div className="card-content card-numero">
            <span className="valor">{egressosDesempregados.length}</span>
            <span className="legenda">egressos desempregados ({taxaEvasaoEmpregabilidade.toFixed(1)}%)</span>
          </div>
        </div>

        <div className="br-card card-compacto">
          <div className="card-header">
            <h2 className="text-weight-bold text-up-01 m-0">Alinhamento do Cargo com a Formação</h2>
          </div>
          <div className="card-content card-numero">
            <span className="valor">{egressosAlinhados.length}</span>
            <span className="legenda">egressos em cargo alinhado ({percentualAlinhado.toFixed(1)}%)</span>
          </div>
        </div>

      </div>

    </div>
  </div>
);


}
export default Dashboard;