import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts';
import { calcularPeriodoIngresso, periodoParaAnos, calcularTempoDecorrido, IndicadorIntegralizacao } from '../utils/periodo';
import './dashboard.css';
import MuralDepoimentos from './muraldepoimentos';

function Dashboard({ alunosDash, historicoDash, dadosInstitucionaisDash, egressoDash, situacaoDiscenteDash, depoimentosDash = [] }) {

  //Para indicadores de Media de Integralização para alunos


  const horasMinimasCurso = 3200;
  const horasPorSemestreMinimo = 360;
  const semestresMinimos = Math.ceil(horasMinimasCurso / horasPorSemestreMinimo);
  const diasPorSemestre = 365.25 / 2;
  const diasMinimos = semestresMinimos * diasPorSemestre;




  const alunosFormados = alunosDash.filter((aluno) => aluno.status === 'formado');

  const ParacadaAluno = alunosFormados.map((aluno) => {
    const ingresso = new Date(aluno.dataIngresso);
    const anoIngresso = ingresso.getFullYear();
    const conclusao = new Date(aluno.dataConclusao);
    const diferencaEmMs = conclusao - ingresso;
    const diferencaEmDiasCalculado = diferencaEmMs / (1000 * 60 * 60 * 24);
   // const diferencaEmDias = Math.max(diferencaEmDiasCalculado, diasMinimos);
    const mes = ingresso.getMonth() + 1;
    const semestre = mes <= 6 ? '1' : '2';
    const periodoIngresso = anoIngresso + '.' + semestre;
    return { ...aluno, diferencaEmDias, anoIngresso, periodoIngresso };
  });

  const gruposFormulario = ParacadaAluno.reduce((acumulador, alunoAtual) => {
    const chave = alunoAtual.periodoIngresso;
    if (!acumulador[chave]) acumulador[chave] = [];
    acumulador[chave].push(alunoAtual.diferencaEmDias);
    return acumulador;
  }, {});

  const mediasPorPeriodoFormulario = Object.keys(gruposFormulario).map((periodo) => {
    const listaDeDias = gruposFormulario[periodo];
    const soma = listaDeDias.reduce((acumulador, dias) => acumulador + dias, 0);
    const media = soma / listaDeDias.length;
    return { periodo, media };
  });

  // Agrupa os registros institucionais por id_discente_mascarado
  const registrosPorId = dadosInstitucionaisDash.reduce((acumulador, registro) => {
    const chave = registro.id_discente_mascarado;
    if (!acumulador[chave]) acumulador[chave] = [];
    acumulador[chave].push(registro);
    return acumulador;
  }, {});

  // Pra cada id, encontra o primeiro e o último período, e calcula a duração
  const duracaoPorId = Object.entries(registrosPorId).map(([id, registros]) => {
    const ordenados = [...registros].sort((a, b) => {
      if (a.ano_matricula !== b.ano_matricula) return a.ano_matricula - b.ano_matricula;
      return a.periodo_matricula - b.periodo_matricula;
    });

    const primeiro = ordenados[0];
    const ultimo = ordenados[ordenados.length - 1];

    const mesInicio = primeiro.periodo_matricula === 1 ? 2 : 8;
    const dataInicio = new Date(primeiro.ano_matricula, mesInicio - 1, 1);

    const mesFim = ultimo.periodo_matricula === 1 ? 6 : 12;
    const dataFim = new Date(ultimo.ano_matricula, mesFim - 1, 1);

    const diferencaEmDiasCalculado = (dataFim - dataInicio) / (1000 * 60 * 60 * 24);
    const diferencaEmDias = Math.max(diferencaEmDiasCalculado, diasMinimos);
    const periodoIngresso = `${primeiro.ano_matricula}.${primeiro.periodo_matricula}`;

    return { id, diferencaEmDias, periodoIngresso };
  });

  const gruposInstitucional = duracaoPorId.reduce((acumulador, item) => {
    if (!acumulador[item.periodoIngresso]) acumulador[item.periodoIngresso] = [];
    acumulador[item.periodoIngresso].push(item.diferencaEmDias);
    return acumulador;
  }, {});

  const mediasPorPeriodoInstitucional = Object.keys(gruposInstitucional).map((periodo) => {
    const listaDeDias = gruposInstitucional[periodo];
    const soma = listaDeDias.reduce((acumulador, dias) => acumulador + dias, 0);
    const media = soma / listaDeDias.length;
    return { periodo, media };
  });

  const todosPeriodos = [...new Set([
    ...mediasPorPeriodoFormulario.map((item) => item.periodo),
    ...mediasPorPeriodoInstitucional.map((item) => item.periodo)
  ])].sort();

  const comparacaoMedias = todosPeriodos.map((periodo) => {
    const doFormulario = mediasPorPeriodoFormulario.find((item) => item.periodo === periodo);
    const doInstitucional = mediasPorPeriodoInstitucional.find((item) => item.periodo === periodo);
    return {
      periodo,
      mediaFormulario: doFormulario ? doFormulario.media : null,
      mediaInstitucional: doInstitucional ? doInstitucional.media : null
    };
  });




  console.log('Comparação de médias:', comparacaoMedias);
  console.log('Exemplo de aluno formado:', alunosFormados[0]);
  console.log('Exemplo de registro institucional:', dadosInstitucionaisDash[0]);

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



  const trancamentosInstitucional = situacaoDiscenteDash.filter(
    (item) => item.status === 'TRANCADO'
  );

  const contagemTrancamentoInstitucional = trancamentosInstitucional.reduce((acumulador, item) => {
    const chave = `${item.ano}.${item.periodo}`;
    acumulador[chave] = (acumulador[chave] || 0) + 1;
    return acumulador;
  }, {});

  const mediaTrancamentoInstitucional = Object.keys(contagemTrancamentoInstitucional).map((periodo) => ({
    periodo,
    quantidade: contagemTrancamentoInstitucional[periodo]
  }));

  const todosPeriodosTrancamento = [...new Set([
    ...mediaTrancamento.map((item) => item.periodo),
    ...mediaTrancamentoInstitucional.map((item) => item.periodo)
  ])].sort();

  const comparacaoTrancamento = todosPeriodosTrancamento.map((periodo) => {
    const doFormulario = mediaTrancamento.find((item) => item.periodo === periodo);
    const doInstitucional = mediaTrancamentoInstitucional.find((item) => item.periodo === periodo);
    return {
      periodo,
      quantidadeFormulario: doFormulario ? doFormulario.quantidade : null,
      quantidadeInstitucional: doInstitucional ? doInstitucional.quantidade : null
    };
  });

  //indicador para alunos criticos do formulario
  //formulario 
  const criticos = new Set();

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

  historicoDash.forEach((registro) => {
    if (getDisciplinas(registro).length >= 3) {
      criticos.add(String(registro.aluno_id));
    }
  });

  // Condição 1: mesma disciplina reprovada em 3+ períodos diferentes

  Object.entries(historicoporAluno).forEach(([alunoId, registros]) => {
    const contagemDisciplinas = {};

    registros.forEach((registro) => {
      const disciplinas = getDisciplinas(registro);
      disciplinas.forEach((disciplina) => {
        contagemDisciplinas[disciplina] = (contagemDisciplinas[disciplina] || 0) + 1;
      });

    });
    if (Object.values(contagemDisciplinas).some((count) => count >= 3)) {
      criticos.add(alunoId);
    }
  });


  // Condição 2:  em 3 disciplinas diferentes em um único período

  const criticonoPeriodo = historicoDash.filter((registro) => getDisciplinas(registro).length >= 3);
  criticonoPeriodo.forEach((registro) => {
    criticos.add(String(registro.aluno_id));
  });

  const discentesCriticos = criticos.size;
  const alunosAtivos = alunosDash.filter((aluno) => aluno.status === 'ativo');


  const percentualCriticos = alunosAtivos.length > 0 ? Math.round((discentesCriticos / alunosAtivos.length) * 100) : 0;


  //Percentual de Alunos  alem do prazo


  const anoAtual = new Date().getFullYear();

  const anosIngresso = alunosDash
    .map((a) => new Date(a.dataIngresso).getFullYear())
    .filter((a) => !isNaN(a) && a <= anoAtual);
  const anoMinimo = anosIngresso.length ? Math.min(...anosIngresso) : anoAtual;
  const anosPrazo = [];
  for (let a = anoAtual; a >= anoMinimo; a--) anosPrazo.push(a);

  const [anoPrazo, setAnoPrazo] = useState(anoAtual);
  const [alemPrazo, setAlemPrazo] = useState({ total: 0, quantidade: 0, percentual: 0 });

  useEffect(() => {
    async function fetchAlemPrazo() {
      try {
        const resposta = await fetch(
          `http://localhost:3001/alunos/alem-do-prazo?ano=${anoPrazo}&anos=4`
        );
        if (!resposta.ok) throw new Error('Rota indisponível');
        setAlemPrazo(await resposta.json());
      } catch (err) {
        console.error('Erro ao buscar além do prazo:', err);
      }
    }
    fetchAlemPrazo();
  }, [anoPrazo]);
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
  const anosUnicos = [...new Set(listaContagem.map((item) => item.ano))].sort((a, b) => a - b);
  const anosInstitucionalUnicos = [...new Set(dadosInstitucionaisDash.map((item) => item.ano_matricula))].sort((a, b) => a - b);


  const topDisciplinasPorAno = anosUnicos.map((ano) => {
    const doAno = listaContagem.filter((item) => item.ano === ano);
    const top5 = doAno.sort((a, b) => b.quantidade - a.quantidade).slice(0, 5);
    return { ano, disciplinas: top5 };
  });
  //institucional



  const [anoSelecionado, setAnoSelecionado] = useState(anosUnicos[0] || null);
  const [anoCriticoSelecionado, setAnoCriticoSelecionado] = useState(anosInstitucionalUnicos[0] || null);

  const disciplinasDoAnoSelecionado = topDisciplinasPorAno.find(
    (item) => item.ano === anoSelecionado
  )?.disciplinas || [];

  const dadosDoAnoCritico = dadosInstitucionaisDash.filter((item) => item.ano_matricula === anoCriticoSelecionado);

  const criticosInstitucionalPorAno = new Set();

  const institucionalPorAlunoAno = dadosDoAnoCritico.reduce((acumulador, registro) => {
    const chave = registro.id_discente_mascarado;
    if (!acumulador[chave]) acumulador[chave] = [];
    acumulador[chave].push(registro);
    return acumulador;
  }, {});

  const reprovacoesDoAno = dadosDoAnoCritico.filter((item) => item.status_matricula === 'REPROVADO');

  const contagemPorIdPeriodoAno = reprovacoesDoAno.reduce((acumulador, item) => {
    const chave = `${item.id_discente_mascarado}-${item.periodo_matricula}`;
    if (!acumulador[chave]) {
      acumulador[chave] = { id: item.id_discente_mascarado, quantidade: 0 };
    }
    acumulador[chave].quantidade++;
    return acumulador;
  }, {});

  Object.values(contagemPorIdPeriodoAno).forEach((item) => {
    if (item.quantidade >= 3) criticosInstitucionalPorAno.add(item.id);
  });

  Object.entries(institucionalPorAlunoAno).forEach(([id, registros]) => {
    const contagemDisciplinas = {};
    registros.forEach((registro) => {
      if (registro.status_matricula === 'REPROVADO') {
        contagemDisciplinas[registro.nome_componente] = (contagemDisciplinas[registro.nome_componente] || 0) + 1;
      }
    });
    if (Object.values(contagemDisciplinas).some((count) => count >= 3)) {
      criticosInstitucionalPorAno.add(id);
    }
  });

  const discentesCriticosDoAno = criticosInstitucionalPorAno.size;
  const totalAlunosDoAno = Object.keys(institucionalPorAlunoAno).length;
  const percentualCriticosDoAno = totalAlunosDoAno > 0
    ? Math.round((discentesCriticosDoAno / totalAlunosDoAno) * 100)
    : 0;
  //final do institucional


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



  const [anoAtivos, setAnoAtivos] = useState(anosInstitucionalUnicos[0] || null);
  const [ativosAno, setAtivosAno] = useState({ total: 0, masculino: 0, feminino: 0, naoInformado: 0 });

  useEffect(() => {
    if (!anoAtivos) return;
    fetch(`http://localhost:3001/api/ativos-por-ano?ano=${anoAtivos}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then(setAtivosAno)
      .catch((err) => console.error('Ativos por ano:', err));
  }, [anoAtivos]);

  const [anoEgressoSel, setAnoEgressoSel] = useState('todos');
  const anosEgresso = [...new Set(
    egressoDash.map((e) => new Date(e.dataConclusao).getFullYear()).filter((a) => !isNaN(a))
  )].sort((a, b) => b - a);

  const totalEgressos = anoEgressoSel === 'todos'
    ? egressoDash.length
    : egressoDash.filter((e) => new Date(e.dataConclusao).getFullYear() === Number(anoEgressoSel)).length;

  useEffect(() => {
    if (anosInstitucionalUnicos.length === 0) return;
    const maisRecente = anosInstitucionalUnicos[anosInstitucionalUnicos.length - 1];
    setAnoAtivos((atual) => atual ?? maisRecente);
    setAnoCriticoSelecionado((atual) => atual ?? maisRecente);
  }, [anosInstitucionalUnicos.length]);

  useEffect(() => {
    if (anosUnicos.length === 0) return;
    setAnoSelecionado((atual) => atual ?? anosUnicos[anosUnicos.length - 1]);
  }, [anosUnicos.length]);





  const [egressosPorAno, setEgressosPorAno] = useState([]);
  const [anoEgressoInst, setAnoEgressoInst] = useState(null);

  useEffect(() => {
    fetch('http://localhost:3001/egresso-institucional/por-ano')
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((lista) => {
        // o MySQL devolve SUM como texto, então converto para número
        const dados = lista.map((i) => ({
          ano: Number(i.ano),
          quantidade: Number(i.quantidade),
          feminino: Number(i.feminino),
          masculino: Number(i.masculino),
        }));
        setEgressosPorAno(dados);
        if (dados.length) setAnoEgressoInst(dados[dados.length - 1].ano); // ano mais recente
      })
      .catch((err) => console.error('Egressos por ano:', err));
  }, []);

  const egressoDoAno = egressosPorAno.find((e) => e.ano === anoEgressoInst)
    || { quantidade: 0, feminino: 0, masculino: 0 };
  const egressoSemSexo = egressoDoAno.quantidade - egressoDoAno.feminino - egressoDoAno.masculino;






  return (
    <div className="container-lg my-4">
      <div className="row mb-4">
        <div className="col-12">
          <h1 className="text-weight-bold text-up-03 border-bottom pb-2">INDICADORES ACADÊMICO</h1>
        </div>
      </div>

      <div className="dashboard-layout">
        <div className="dashboard-main">

          <div className="br-card">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Média de Integralização (Comparativo)</h2>
            </div>
            <div className="card-content">
              <div className="grafico-container">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={comparacaoMedias}>
                    <XAxis dataKey="periodo" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="mediaFormulario" name="Dado do Formulário" stroke="#1351b4" strokeWidth={2} />
                    <Line type="monotone" dataKey="mediaInstitucional" name="Dado Institucional" stroke="#88094f" strokeWidth={2} />
                  </LineChart>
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
                  <BarChart data={comparacaoTrancamento}>
                    <XAxis dataKey="periodo" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="quantidadeFormulario" fill="#1351b4" name="Dado do Formulário" />
                    <Bar dataKey="quantidadeInstitucional" fill="#b90b0b" name="Dado Institucional" />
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
                    <Bar dataKey="quantidade" fill="#092288" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>


          </div>
          <div className="br-card" style={{ marginTop: '16px' }}>
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Mural de Depoimentos</h2>
            </div>
            <div className="card-content">
              <MuralDepoimentos depoimentos={depoimentosDash} />
            </div>
          </div>

        </div>

        {/* SIDEBAR: cards numéricos pequenos, empilhados */}
        <div className="dashboard-sidebar">
          <div className="br-card card-compacto">

            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Discentes Ativos</h2>
            </div>
            <div className="card-content">
              <div className="criticos-comparativo">
                <div>
                  <span className="valor">{ativosAno.feminino}</span>
                  <span className="legenda">Feminino</span>
                </div>
                <div>
                  <span className="valor">{ativosAno.masculino}</span>
                  <span className="legenda">Masculino</span>
                </div>
              </div>
              <p style={{ fontSize: '12px', marginTop: '6px' }}>
                Total em {anoAtivos}: {ativosAno.total}
                {ativosAno.naoInformado > 0 && ` (${ativosAno.naoInformado} sem sexo informado)`}
              </p>
              <select
                className="br-select"
                value={anoAtivos || ''}
                onChange={(e) => setAnoAtivos(Number(e.target.value))}
                style={{ marginTop: '8px', padding: '4px', width: '100%' }}
              >
                {anosInstitucionalUnicos.map((ano) => (
                  <option key={ano} value={ano}>{ano}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="br-card card-compacto">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Egressos por Ano</h2>
            </div>
            <div className="card-content">
              <div className="criticos-comparativo">
                <div>
                  <span className="valor">{egressoDoAno.feminino}</span>
                  <span className="legenda">Feminino</span>
                </div>
                <div>
                  <span className="valor">{egressoDoAno.masculino}</span>
                  <span className="legenda">Masculino</span>
                </div>
              </div>
              <p style={{ fontSize: '12px', marginTop: '6px' }}>
                Total em {anoEgressoInst || '—'}: {egressoDoAno.quantidade}
                {egressoSemSexo > 0 && ` (${egressoSemSexo} sem sexo informado)`}
              </p>
              <select
                className="br-select"
                value={anoEgressoInst || ''}
                onChange={(e) => setAnoEgressoInst(Number(e.target.value))}
                style={{ marginTop: '8px', padding: '4px', width: '100%' }}
              >
                {egressosPorAno.map((e) => (
                  <option key={e.ano} value={e.ano}>{e.ano}</option>
                ))}
              </select>
            </div>
          </div>


          <div className="br-card card-compacto">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Índice de Discentes Críticos</h2>
            </div>
            <div className="card-content">
              <div className="criticos-comparativo">
                <div>
                  <span className="valor">{discentesCriticos}</span>
                  <span className="legenda">Formulário ({percentualCriticos}%)</span>
                </div>
                <div>
                  <span className="valor">{discentesCriticosDoAno}</span>
                  <span className="legenda">Institucional em {anoCriticoSelecionado} ({percentualCriticosDoAno}%)</span>
                </div>
              </div>

              <select
                className="br-select"
                value={anoCriticoSelecionado || ''}
                onChange={(e) => setAnoCriticoSelecionado(Number(e.target.value))}
                style={{ marginTop: '8px', padding: '4px', width: '100%' }}
              >
                {anosInstitucionalUnicos.map((ano) => (
                  <option key={ano} value={ano}>
                    {ano}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="br-card card-compacto">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Discentes Além do Prazo</h2>
            </div>
            <div className="card-content card-numero">
              <span className="valor">{alemPrazo.quantidade}</span>
              <span className="legenda">
                em {anoPrazo}, com 4+ anos no curso ({Number(alemPrazo.percentual).toFixed(1)}% de {alemPrazo.total})
              </span>
              <select
                className="br-select"
                value={anoPrazo}
                onChange={(e) => setAnoPrazo(Number(e.target.value))}
                style={{ marginTop: '8px', padding: '4px', width: '100%' }}
              >
                {anosPrazo.map((ano) => (
                  <option key={ano} value={ano}>{ano}</option>
                ))}
              </select>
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




        </div> {/* fim do dashboard-layout */}
      </div>

    </div>


  );
}
export default Dashboard;