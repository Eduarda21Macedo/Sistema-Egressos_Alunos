import React, { useState, useEffect } from 'react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts';
import { calcularPeriodoIngresso, periodoParaAnos, calcularTempoDecorrido, IndicadorIntegralizacao } from '../utils/periodo';
import './dashboard.css';
import MuralDepoimentos from './muraldepoimentos';

function Dashboard({ alunosDash, historicoDash, dadosInstitucionaisDash, egressoDash, situacaoDiscenteDash, depoimentosDash = [] }) {
  const [carregando, setCarregando] = useState(false);
  const [noticias, setNoticias] = useState([]);
  //Para indicadores de Media de Integralização para alunos


  const horasMinimasCurso = 3200;
  const horasPorSemestreMinimo = 360;
  const semestresMinimos = Math.ceil(horasMinimasCurso / horasPorSemestreMinimo);
  const diasPorSemestre = 365.25 / 2;
  const diasMinimos = semestresMinimos * diasPorSemestre;

  //  cards pequenos
  const [anoSelecionadoCardPequeno, setAnoSelecionadoCardPequeno] = useState(new Date().getFullYear());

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
    return { ...aluno, diferencaEmDias: diferencaEmDiasCalculado, anoIngresso, periodoIngresso };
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

  const anosInstitucionalUnicos = [
    ...new Set(dadosInstitucionaisDash.map((item) => item.ano_matricula))
  ].sort((a, b) => a - b);

  const anosIngresso = alunosDash
    .map((a) => new Date(a.dataIngresso).getFullYear())
    .filter((a) => !isNaN(a) && a <= anoAtual);
  const anoMinimo = anosIngresso.length ? Math.min(...anosIngresso) : anoAtual;
  const anosPrazo = [];
  for (let a = anoAtual; a >= anoMinimo; a--) anosPrazo.push(a);

  const [alemPrazo, setAlemPrazo] = useState({
    total: 0,
    quantidade: 0,
    percentual: 0
  });

  useEffect(() => {
    if (!anosInstitucionalUnicos.includes(anoSelecionadoCardPequeno)) {
      return;
    }

    async function buscarAlemPrazo() {
      try {
        const resposta = await fetch(
          `http://localhost:3001/alunos/alem-do-prazo?ano=${anoSelecionadoCardPequeno}&anos=4`
        );

        if (!resposta.ok) {
          throw new Error('Rota indisponível');
        }

        const dados = await resposta.json();
        setAlemPrazo(dados);
      } catch (err) {
        console.error('Erro ao buscar além do prazo:', err);
      }
    }

    buscarAlemPrazo();
  }, [anoSelecionadoCardPequeno, anosInstitucionalUnicos.join(',')]);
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

  useEffect(() => {
    if (anosInstitucionalUnicos.length === 0) return;

    setAnoSelecionadoCardPequeno((anoAtual) => {
      if (anosInstitucionalUnicos.includes(anoAtual)) {
        return anoAtual;
      }

      return anosInstitucionalUnicos[
        anosInstitucionalUnicos.length - 1
      ];
    });
  }, [anosInstitucionalUnicos.join(',')]);

  const topDisciplinasPorAno = anosUnicos.map((ano) => {
    const doAno = listaContagem.filter((item) => item.ano === ano);
    const top5 = doAno.sort((a, b) => b.quantidade - a.quantidade).slice(0, 5);
    return { ano, disciplinas: top5 };
  });
  //institucional



  const [anoSelecionado, setAnoSelecionado] = useState(anosUnicos[0] || null);
  // const [anoCriticoSelecionado, setAnoCriticoSelecionado] = useState(anosInstitucionalUnicos[0] || null);

  const disciplinasDoAnoSelecionado = topDisciplinasPorAno.find(
    (item) => item.ano === anoSelecionado
  )?.disciplinas || [];

  const dadosDoAnoCritico = dadosInstitucionaisDash.filter(
    (item) =>
      Number(item.ano_matricula) ===
      Number(anoSelecionadoCardPequeno)
  );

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

  const [ativosAno, setAtivosAno] = useState({
    total: 0,
    masculino: 0,
    feminino: 0,
    naoInformado: 0
  });

  useEffect(() => {
    if (!anosInstitucionalUnicos.includes(anoSelecionadoCardPequeno)) {
      return;
    }

    async function buscarAtivos() {
      try {
        const resposta = await fetch(
          `http://localhost:3001/api/ativos-por-ano?ano=${anoSelecionadoCardPequeno}`
        );

        if (!resposta.ok) {
          throw new Error(`Erro ${resposta.status}`);
        }

        const dados = await resposta.json();
        setAtivosAno(dados);
      } catch (err) {
        console.error('Ativos por ano:', err);
      }
    }

    buscarAtivos();
  }, [anoSelecionadoCardPequeno, anosInstitucionalUnicos.join(',')]);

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
    // setAnoAtivos((atual) => atual ?? maisRecente);
    // setAnoCriticoSelecionado((atual) => atual ?? maisRecente);
  }, [anosInstitucionalUnicos.length]);

  useEffect(() => {
    if (anosUnicos.length === 0) return;
    setAnoSelecionado((atual) => atual ?? anosUnicos[anosUnicos.length - 1]);
  }, [anosUnicos.length]);





  const [egressosPorAno, setEgressosPorAno] = useState([]);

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
        // if (dados.length) setAnoEgressoInst(dados[dados.length - 1].ano); // ano mais recente
      })
      .catch((err) => console.error('Egressos por ano:', err));
  }, []);

  const egressoDoAno = egressosPorAno.find(
    (e) => e.ano === anoSelecionadoCardPequeno
  ) || {
    quantidade: 0,
    feminino: 0,
    masculino: 0
  };

  const egressoSemSexo =
    egressoDoAno.quantidade -
    egressoDoAno.feminino -
    egressoDoAno.masculino;

  // TSG - Taxa de Sucesso na Graduação, por coorte de ingresso
  const [tsgAgrupar, setTsgAgrupar] = useState('ano');
  const [tsgPrazo, setTsgPrazo] = useState(10);
  const [tsgCoortes, setTsgCoortes] = useState([]);
  const [tsgCoorteSel, setTsgCoorteSel] = useState('');
  const [tsgMostrarIncompletas, setTsgMostrarIncompletas] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:3001/api/tsg?agrupar=${tsgAgrupar}&prazo=${tsgPrazo}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((dados) => {
        const lista = Array.isArray(dados.coortes) ? dados.coortes : [];
        setTsgCoortes(lista);
        // mantém a coorte escolhida; se não existir mais (troca de ano/semestre), usa a última coorte completa
        setTsgCoorteSel((atual) => {
          if (lista.some((c) => c.rotulo === atual)) return atual;
          const ultimaCompleta = [...lista].reverse().find((c) => c.prazoCompleto);
          const escolhida = ultimaCompleta || lista[lista.length - 1];
          return escolhida ? escolhida.rotulo : '';
        });
      })
      .catch((err) => console.error('TSG:', err));
  }, [tsgAgrupar, tsgPrazo]);

  const tsgDadosGrafico = tsgMostrarIncompletas
    ? tsgCoortes
    : tsgCoortes.filter((c) => c.prazoCompleto);
  const tsgCoorte = tsgCoortes.find((c) => c.rotulo === tsgCoorteSel) || null;


  // Tempo médio de conclusão, por coorte de ingresso
  const [tcAgrupar, setTcAgrupar] = useState('ano');
  const [tcPrazo, setTcPrazo] = useState(12);
  const [tcCoortes, setTcCoortes] = useState([]);
  const [tcGeral, setTcGeral] = useState(null);
  const [tcMostrarIncompletas, setTcMostrarIncompletas] = useState(false);

  useEffect(() => {
    fetch(`http://localhost:3001/api/tempo-conclusao?agrupar=${tcAgrupar}&prazo=${tcPrazo}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((dados) => {
        setTcCoortes(Array.isArray(dados.coortes) ? dados.coortes : []);
        setTcGeral(dados.geral || null);
      })
      .catch((err) => console.error('Tempo de conclusão:', err));
  }, [tcAgrupar, tcPrazo]);

  // só coortes com ao menos um concluído com data; incompletas ficam ocultas por padrão
  const tcDadosGrafico = tcCoortes.filter(
    (c) => c.mediaSemestres !== null && (tcMostrarIncompletas || c.prazoCompleto)
  );


  // Evasão: em que semestre o aluno sai
  const [evasaoIngresso, setEvasaoIngresso] = useState('todas');
  const [evasaoVisao, setEvasaoVisao] = useState('curso');
  const [evasao, setEvasao] = useState(null);

  useEffect(() => {
    fetch(`http://localhost:3001/api/evasao?ingresso=${evasaoIngresso}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then(setEvasao)
      .catch((err) => console.error('Evasão:', err));
  }, [evasaoIngresso]);

  const evasaoDadosGrafico = evasao
    ? (evasaoVisao === 'curso' ? evasao.distribuicaoCurso : evasao.distribuicaoCalendario)
    : [];


  const ROTULOS = {
  aviso: 'Aviso',
  noticia: 'Notícia',
  evento: 'Evento',
  oportunidade: 'Oportunidade'
};

function formatarDataHora(data) {
  if (!data) return '';

  const dataConvertida = new Date(data);

  if (isNaN(dataConvertida.getTime())) return '';

  return dataConvertida.toLocaleString('pt-BR');
}
  useEffect(() => {
    async function buscarNoticias() {
      setCarregando(true);

      try {
        const resposta = await fetch('http://localhost:3001/noticias');

        if (!resposta.ok) {
          throw new Error(`Erro ao buscar notícias: ${resposta.status}`);
        }

        const dados = await resposta.json();

        setNoticias(Array.isArray(dados) ? dados : []);
      } catch (erro) {
        console.error('Erro ao carregar notícias:', erro);
        setNoticias([]);
      } finally {
        setCarregando(false);
      }
    }

    buscarNoticias();
  }, []);

        useEffect(() => {
    if (!anosInstitucionalUnicos.includes(anoSelecionadoCardPequeno)) {
      return;
    }

    async function buscarAlemPrazo() {
      try {
        const resposta = await fetch(
          `http://localhost:3001/api/alem-do-prazo?ano=${anoSelecionadoCardPequeno}&prazo=8`
        );

        if (!resposta.ok) {
          throw new Error('Rota indisponível');
        }

        const dados = await resposta.json();
        setAlemPrazo({
          total: dados.total.ativos,
          quantidade: dados.total.alemPrazo,
          percentual: dados.total.percentualAlemPrazo,
        });
      } catch (err) {
        console.error('Erro ao buscar além do prazo:', err);
      }
    }

    buscarAlemPrazo();
  }, [anoSelecionadoCardPequeno, anosInstitucionalUnicos.join(',')]);





  return (
    <div className="container-lg my-4">
      <div className="row mb-4">
        <div className="col-12">
          <h1 className="text-weight-bold text-up-03 border-bottom pb-2">INDICADORES ACADÊMICO</h1>
        </div>
      </div>

      <div className="dashboard-layout">
        <div className="dashboard-main">

          {/* <div className="br-card">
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
          </div> */}
           <div className="br-card">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Tempo de Conclusão por Coorte</h2>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '8px' }}>
                <select
                  className="br-select"
                  value={tcAgrupar}
                  onChange={(e) => setTcAgrupar(e.target.value)}
                  style={{ padding: '6px' }}
                >
                  <option value="ano">Coorte por ano</option>
                  <option value="semestre">Coorte por semestre</option>
                </select>
                <select
                  className="br-select"
                  value={tcPrazo}
                  onChange={(e) => setTcPrazo(Number(e.target.value))}
                  style={{ padding: '6px' }}
                >
                  {[10, 12, 14, 16].map((n) => (
                    <option key={n} value={n}>Coorte completa após {n} semestres</option>
                  ))}
                </select>
                <label style={{ fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={tcMostrarIncompletas}
                    onChange={(e) => setTcMostrarIncompletas(e.target.checked)}
                  />{' '}
                  Mostrar coortes incompletas
                </label>
              </div>
            </div>
            <div className="card-content">
              <div className="grafico-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tcDadosGrafico}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="rotulo" />
                    <YAxis unit=" sem." />
                    <Tooltip formatter={(valor) => (valor === null || valor === undefined ? '—' : `${valor} semestres`)} />
                    <Legend />
                    <Bar dataKey="mediaSemestres" name="Média" fill="#1351b4" />
                    <Bar dataKey="medianaSemestres" name="Mediana" fill="#1a5c4a" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p style={{ fontSize: '12px', marginTop: '6px' }}>
                Semestres contados a partir do de ingresso (ingresso e conclusão no mesmo semestre = 1), considerando só
                quem concluiu. Em coortes incompletas, só aparecem os que concluíram mais rápido, então a média fica
                artificialmente baixa — por isso elas ficam ocultas por padrão.
              </p>
            </div>

            <div className="card-compacto">
              <div className="card-header">
                <h2 className="text-weight-bold text-up-01 m-0">Tempo Médio de Conclusão</h2>
              </div>
              <div className="card-content card-numero">
                {tcGeral && tcGeral.mediaSemestres !== null ? (
                  <>
                    <span className="valor">{tcGeral.mediaSemestres}</span>
                    <span className="legenda">
                      semestres (≈ {tcGeral.mediaAnos} anos), média de {tcGeral.concluidosComData} concluintes de coortes completas
                    </span>
                    <span className="legenda">Mediana: {tcGeral.medianaSemestres} semestres</span>
                  </>
                ) : (
                  <span className="legenda">Sem coortes completas com data de conclusão.</span>
                )}
              </div>
            </div>


          </div>
          <div className="br-card">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Numero de Trancamentos Semestral</h2>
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
                style={{ marginTop: '8px', padding: '4px', maxWidth: '100px' }}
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
                <ResponsiveContainer width="90%" height="90%">
                  <BarChart data={disciplinasDoAnoSelecionado} margin={{ top: 20, right: 30, left: 10, bottom: 60 }}>
                   <XAxis  dataKey="disciplina"   interval={0}  angle={-45} textAnchor="end"  height={90}  tick={{ fontSize: 7 }} dx={-5} dy={5}/>
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="quantidade" fill="#092288" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>


          </div>
          <div className="br-card">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Taxa de Sucesso na Graduação (TSG) por Coorte</h2>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '8px' }}>
                <select
                  className="br-select"
                  value={tsgAgrupar}
                  onChange={(e) => setTsgAgrupar(e.target.value)}
                  style={{ padding: '6px' }}
                >
                  <option value="ano">Coorte por ano</option>
                  <option value="semestre">Coorte por semestre</option>
                </select>
                <select
                  className="br-select"
                  value={tsgPrazo}
                  onChange={(e) => setTsgPrazo(Number(e.target.value))}
                  style={{ padding: '6px' }}
                >
                  {[8, 10, 12, 15].map((n) => (
                    <option key={n} value={n}>Prazo: {n} semestres</option>
                  ))}
                </select>
                <label style={{ fontSize: '13px' }}>
                  <input
                    type="checkbox"
                    checked={tsgMostrarIncompletas}
                    onChange={(e) => setTsgMostrarIncompletas(e.target.checked)}
                  />{' '}
                  Mostrar coortes incompletas
                </label>
              </div>
            </div>
            <div className="card-content">
              <div className="grafico-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={tsgDadosGrafico}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="rotulo" />
                    <YAxis domain={[0, 100]} unit="%" />
                    <Tooltip formatter={(valor) => (valor === null || valor === undefined ? '—' : `${valor}%`)} />
                    <Legend />
                    <Bar dataKey="tsgFinal" name="Concluíram (qualquer época)" fill="#1a5c4a" />
                    <Bar dataKey="tsgPrazo" name={`Concluíram em até ${tsgPrazo} semestres`} fill="#1351b4" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <p style={{ fontSize: '12px', marginTop: '6px' }}>
                Coorte completa = todos os ingressantes já tiveram {tsgPrazo} semestres para concluir.
                Em coortes incompletas, a TSG no prazo não é calculada e a final tende a subir.
              </p>
            </div>

            <div className="card-compacto">
              <div className="card-header">
                <h2 className="text-weight-bold text-up-01 m-0">TSG da Coorte</h2>
              </div>
              <div className="card-content card-numero">
                {tsgCoorte ? (
                  <>
                    <span className="valor">{tsgCoorte.tsgFinal.toFixed(1)}%</span>
                    <span className="legenda">
                      {tsgCoorte.concluidos} de {tsgCoorte.ingressantes} ingressantes de {tsgCoorte.rotulo} concluíram
                    </span>
                    <span className="legenda">
                      {tsgCoorte.prazoCompleto
                        ? `Em até ${tsgPrazo} semestres: ${tsgCoorte.tsgPrazo.toFixed(1)}% (${tsgCoorte.concluidosNoPrazo})`
                        : `Coorte ainda não completou ${tsgPrazo} semestres: taxa em andamento`}
                    </span>
                    <span className="legenda">
                      Ativos: {tsgCoorte.ativos} · Trancados: {tsgCoorte.trancados} · Evadidos: {tsgCoorte.evadidos}
                      {tsgCoorte.desconhecidos > 0 && ` · Desconhecidos: ${tsgCoorte.desconhecidos}`}
                    </span>
                    {tsgCoorte.concluidosSemData > 0 && (
                      <span className="legenda">
                        {tsgCoorte.concluidosSemData} concluído(s) sem data de conclusão na situação por período (ficam fora do cálculo no prazo)
                      </span>
                    )}
                  </>
                ) : (
                  <span className="legenda">Sem dados de coorte.</span>
                )}
                <select
                  className="br-select"
                  value={tsgCoorteSel}
                  onChange={(e) => setTsgCoorteSel(e.target.value)}
                  style={{ marginTop: '8px', padding: '4px', width: '100%' }}
                >
                  {tsgCoortes.map((c) => (
                    <option key={c.rotulo} value={c.rotulo}>{c.rotulo}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>


          <div className="br-card">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Em que Semestre o Aluno Evade</h2>
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '8px' }}>
                <select
                  className="br-select"
                  value={evasaoVisao}
                  onChange={(e) => setEvasaoVisao(e.target.value)}
                  style={{ padding: '6px' }}
                >
                  <option value="curso">Semestre do curso (1º, 2º, ...)</option>
                  <option value="calendario">Semestre do calendário (2019.1, ...)</option>
                </select>
                <select
                  className="br-select"
                  value={evasaoIngresso}
                  onChange={(e) => setEvasaoIngresso(e.target.value)}
                  style={{ padding: '6px' }}
                >
                  <option value="todas">Todas as coortes</option>
                  {(evasao?.anosIngresso || []).map((ano) => (
                    <option key={ano} value={ano}>Ingressantes de {ano}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="card-content">
              <div className="grafico-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={evasaoDadosGrafico}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="rotulo" />
                    <YAxis />
                    <Tooltip
                      formatter={(valor, nome, item) =>
                        nome === 'Evadidos' ? [`${valor} (${item.payload.percentual}%)`, nome] : [valor, nome]
                      }
                    />
                    <Bar dataKey="quantidade" name="Evadidos" fill="#b90b0b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              {evasao && (
                <p style={{ fontSize: '12px', marginTop: '6px' }}>
                  {evasao.evadidos} evadidos de {evasao.ingressantes} ingressantes ({evasao.taxaEvasao}%) —
                  considerando cancelados, desligados e excluídos.
                  {evasao.aproximados > 0 &&
                    ` Em ${evasao.aproximados} casos o semestre exato não consta na situação por período; usei o último semestre com registro.`}
                  {evasao.semData > 0 && ` ${evasao.semData} sem nenhum registro por período (fora do gráfico).`}
                  {evasao.inconsistentes > 0 && ` ${evasao.inconsistentes} com evasão anterior ao ingresso (fora do gráfico).`}
                </p>
              )}
            </div>
            <div className="card-compacto">
              <div className="card-header">
                <h2 className="text-weight-bold text-up-01 m-0">Semestre Mais Crítico para Evasão</h2>
              </div>
              <div className="card-content card-numero">
                {evasao && evasao.pico ? (
                  <>
                    <span className="valor">{evasao.pico.rotulo}</span>
                    <span className="legenda">
                      semestre com mais saídas ({evasao.pico.percentual}% dos {evasao.comData} evadidos)
                    </span>
                    <span className="legenda">Mediana: {evasao.medianaSemestre}º semestre</span>
                  </>
                ) : (
                  <span className="legenda">Sem dados de evasão.</span>
                )}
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

          <h2 style={{ marginTop: 0 }}>Notícias</h2>

          {carregando ? (
            <p>Carregando...</p>
          ) : noticias.length === 0 ? (
            <p>Ainda não há notícias.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {noticias.map((n) => (
                <div key={n.id} className="br-card">
                  <div className="card-content">
                    <div style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>
                      <strong>{ROTULOS[n.tipo] || n.tipo}</strong>
                      {' · '}{formatarDataHora(n.criado_em)}
                      {n.autor ? ` · ${n.autor}` : ''}
                    </div>
                    <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{n.texto}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>

        {/* SIDEBAR: cards numéricos pequenos, empilhados */}

        <div className="dashboard-sidebar">
          <div className="seletor-ano-global">
            <label htmlFor="ano-global">Selecionar ano:</label>
            <select
              id="ano-global"
              className="br-select"
              value={anoSelecionado}
              onChange={(e) => setAnoSelecionadoCardPequeno(Number(e.target.value))}
            >
              {anosInstitucionalUnicos.map((ano) => (
                <option key={ano} value={ano}>
                  {ano}
                </option>
              ))}
            </select>
          </div>  <div className="br-card card-compacto">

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
                Total em {anoSelecionadoCardPequeno}: {ativosAno.total}
                {ativosAno.naoInformado > 0 &&
                  ` (${ativosAno.naoInformado} sem sexo informado)`}
              </p>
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
                Total em {anoSelecionadoCardPequeno}: {egressoDoAno.quantidade}
                {egressoSemSexo > 0 &&
                  ` (${egressoSemSexo} sem sexo informado)`}
              </p>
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
                  <span className="legenda">
                    Institucional em {anoSelecionadoCardPequeno} ({percentualCriticosDoAno}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="br-card card-compacto">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Discentes Além do Prazo</h2>
            </div>
            <div className="card-content card-numero">
              <span className="valor">{alemPrazo.quantidade}</span>
              <span className="legenda">
                em {anoSelecionadoCardPequeno}, com 4+ anos no curso (
                {Number(alemPrazo.percentual).toFixed(1)}% de {alemPrazo.total})
              </span>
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