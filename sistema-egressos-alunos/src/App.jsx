import { useState, useEffect } from 'react';
import Menu from './componentes/menuVisitante';
import Dashboard from './componentes/dashboard';
import LoginCoordenador from './componentes/login';
import ImportarDados from './componentes/importdados';
import Depoimentos from './componentes/depoimentos';
import Validar from './componentes/validar';
import LoginUsuario from './componentes/loginUsuario';
import FormularioAlunoEgresso from './componentes/formularioAlunoEgresso';
import Noticias from './componentes/noticias';



export default function App() {
  const [paginaAtual, setPaginaAtual] = useState('dashboard');
  const [alunos, setAlunos] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [egresso, setEgresso] = useState([]);
  const [depoimentos, setDepoimentos] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [noticias, setNoticias] = useState([]);

  // restante do código


  const carregarAlunos = async () => {
    const resposta = await fetch('http://localhost:3001/alunos');
    const listadeAlunos = await resposta.json();
    setAlunos(Array.isArray(listadeAlunos) ? listadeAlunos : []);
  };
  useEffect(() => {
    carregarAlunos();
  }, []);

  //acha os egresso 
  const carregarEgresso = async () => {
    const resposta = await fetch('http://localhost:3001/egresso');
    const lista = await resposta.json();
    setEgresso(Array.isArray(lista) ? lista : []);
  };
  useEffect(() => {
    carregarEgresso();
  }, []);

  //busca de historico para jogar a rota no dashboard
  useEffect(() => {
    async function fetchHistorico() {
      const resposta = await fetch('http://localhost:3001/historico');
      const listadeHistorico = await resposta.json();
      console.log(listadeHistorico);
      setHistorico(Array.isArray(listadeHistorico) ? listadeHistorico : []);
    }
    fetchHistorico();
  }, []);

  //busca de dados institucionais 
  const [dadosInstitucionais, setDadosInstitucionais] = useState([]);

  useEffect(() => {
    async function fetchDadosInstitucionais() {
      const resposta = await fetch('http://localhost:3001/dadosinstitucional');
      const lista = await resposta.json();
      setDadosInstitucionais(Array.isArray(lista) ? lista : []);
    }
    fetchDadosInstitucionais();
  }, []);

const [disciplinas, setDisciplinas] = useState([]);

useEffect(() => {
  const buscarDisciplinas = async () => {
    try {
      const resposta = await fetch(
        'http://localhost:3001/api/disciplinas'
      );

      if (!resposta.ok) {
        throw new Error('Erro ao buscar disciplinas');
      }

      const dados = await resposta.json();
      setDisciplinas(dados);

    } catch (erro) {
      console.error(erro);
    }
  };

  buscarDisciplinas();
}, []);

  //   const aoCadastrar = async (novoAluno) => {
  //     console.log(novoAluno);
  //     const resposta = await fetch ('http://localhost:3001/alunos',{
  //       method: 'POST',
  //       headers: {
  //         'Content-Type': 'application/json'
  //       },
  //       body: JSON.stringify(novoAluno)
  //     }) ;
  //     const dados = await resposta.json();
  //     setAlunos([...alunos, {...novoAluno, id: dados.id}]);

  //     novoAluno.historicoAcademico.forEach(async (periodo) => {
  //       await fetch('http://localhost:3001/historico', {
  //       method: 'POST',
  //       headers: { 'Content-Type': 'application/json' },
  //       body: JSON.stringify({
  //         aluno_id: dados.id,
  //         periodo: periodo.periodo,
  //         trancou: periodo.trancou,
  //         disciplinas_reprovadas: periodo.disciplinasReprovadas
  //         })
  //       });
  //   });
  // }

  const aoCadastrar = async (novoCadastro) => {
    console.log("8=D");
    try {
      console.log('Dados enviados para o backend:', novoCadastro);

      const resposta = await fetch('http://localhost:3001/cadastros', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(novoCadastro),
      });

      const dados = await resposta.json();

      if (!resposta.ok) {
        throw new Error(dados.erro || 'Erro ao cadastrar.');
      }

      // Atualiza a lista correspondente ao tipo cadastrado.
      if (novoCadastro.tipoCadastro === 'aluno') {
        setAlunos((anteriores) => [
          ...anteriores,
          {
            ...novoCadastro,
            id: dados.alunoId,
            usuario_id: dados.usuarioId,
          },
        ]);
      } else if (novoCadastro.tipoCadastro === 'egresso') {
        setEgresso((anteriores) => [
          ...anteriores,
          {
            ...novoCadastro,
            id: dados.alunoId,
            usuario_id: dados.usuarioId,
          },
        ]);
      }

      return dados;
    } catch (erro) {
      console.error('Erro no cadastro:', erro);
      throw erro;
    }
  };


  const aoCadastrarEgresso = async (novoEgresso) => {
    const resposta = await fetch('http://localhost:3001/egresso', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(novoEgresso)
    });
    const dados = await resposta.json();
    setEgresso([...egresso, { ...novoEgresso, id: dados.id }]);
  };



  const mudarPagina = (pagina) => {
    setPaginaAtual(pagina);
  };


  const [tokenCoordenador, setTokenCoordenador] = useState(null);
  const [nomeCoordenador, setNomeCoordenador] = useState('');

  // Sessão de qualquer usuário logado: { token, nome, papel: 'aluno' | 'coordenador', validacao }
  const [sessao, setSessao] = useState(null);

  // login antigo do coordenador (tela "Login")
  const aoLogar = (token, nome) => {
    setTokenCoordenador(token);
    setNomeCoordenador(nome);
    setSessao({ token, nome, papel: 'coordenador', validacao: null });
    setPaginaAtual('dashboard');
  };

  // login único (tela "Login Usuário"): aluno, egresso ou coordenador
  const aoLogarUsuario = (dados) => {
    setSessao(dados);
    if (dados.papel === 'coordenador') {
      setTokenCoordenador(dados.token);
      setNomeCoordenador(dados.nome);
    }
    setPaginaAtual('dashboard');
  };

  const aoSair = () => {
    setSessao(null);
    setTokenCoordenador(null);
    setNomeCoordenador('');
    setPaginaAtual('dashboard');
  };

  // O servidor descobre o aluno pelo token e só aceita quem já foi validado.
  const cadastroDepoimento = async (texto) => {
    const resposta = await fetch('http://localhost:3001/depoimento', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessao?.token}`
      },
      body: JSON.stringify({ texto })
    });
    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      throw new Error(dados.erro || 'Erro ao enviar depoimento.');
    }

    carregarDepoimentos(); // já publicado: atualiza o mural
    return dados;
  };


  const [situacaoDiscente, setSituacaoDiscente] = useState([]);
  useEffect(() => {
    async function fetchSituacaoDiscente() {
      const resposta = await fetch('http://localhost:3001/situacaodiscente');
      const lista = await resposta.json();
      setSituacaoDiscente(Array.isArray(lista) ? lista : []);
    }
    fetchSituacaoDiscente();
  }, []);



  const carregarDepoimentos = async () => {
    const resposta = await fetch('http://localhost:3001/depoimentos');
    const lista = await resposta.json();
    setDepoimentos(Array.isArray(lista) ? lista : []);
  };
  useEffect(() => {
    carregarDepoimentos();
  }, []);

  // recarrega a lista pública depois que o coordenador valida algo
  const aoValidar = (tabela) => {
    if (tabela === 'alunos') carregarAlunos();
    if (tabela === 'egresso') carregarEgresso();
  };



  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#f3f5f7', fontFamily: 'Arial, sans-serif' }}>
      <Menu mudarPagina={mudarPagina} paginaAtual={paginaAtual} coordenadorLogado={!!tokenCoordenador} usuarioLogado={!!sessao} nomeUsuario={sessao?.nome} aoSair={aoSair} />


      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
        {/* {paginaAtual === 'cadastro' && <FormularioAluno aoCadastrar={aoCadastrar} />} */}
        {paginaAtual === 'dashboard' && (
          <Dashboard
            alunosDash={alunos}
            historicoDash={historico}
            dadosInstitucionaisDash={dadosInstitucionais}
            egressoDash={egresso}
            situacaoDiscenteDash={situacaoDiscente}
            depoimentosDash={depoimentos}
            noticiasDash={sessao?.token ? <Noticias token={sessao.token} /> : []}
          />
        )}
        {paginaAtual === 'cadastro' && <FormularioAlunoEgresso aoCadastrar={aoCadastrar} />}
        {paginaAtual === 'login' && <LoginCoordenador aoLogar={aoLogar} />}
        {paginaAtual === 'importar' && <ImportarDados token={tokenCoordenador} />}
        {paginaAtual === 'validar' && tokenCoordenador && <Validar token={tokenCoordenador} aoAtualizar={aoValidar} />}
        {paginaAtual === 'depoimentos' && <Depoimentos cadastroDepoimento={cadastroDepoimento} logado={!!sessao} irParaLogin={() => mudarPagina('loginUsuario')} />}
        {paginaAtual === 'noticias' && <Noticias token={sessao?.token} />}
        {paginaAtual === 'loginUsuario' && <LoginUsuario mudarPagina={mudarPagina} aoLogarUsuario={aoLogarUsuario} />}

      </div>
    </div>
  );
}
