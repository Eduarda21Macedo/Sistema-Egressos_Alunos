import { useState, useEffect } from 'react';
import FormularioAluno from './componentes/formularioAluno';
import Menu from './componentes/menuVisitante';
import Dashboard from './componentes/dashboard';
import FormularioEgresso from './componentes/formularioEgresso';
import LoginCoordenador from './componentes/login';
import ImportarDados from './componentes/importdados';
import Depoimentos from './componentes/depoimentos';
import Validar from './componentes/validar';
import CadastroUsuario from './componentes/loginUsuario';



export default function App() {
  const [paginaAtual, setPaginaAtual] = useState('dashboard');
  const [alunos, setAlunos] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [egresso,setEgresso] = useState([]);
  const [depoimentos, setDepoimentos] = useState([]);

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

  const aoCadastrar = async (novoAluno) => {
    console.log(novoAluno);
    const resposta = await fetch ('http://localhost:3001/alunos',{
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(novoAluno)
    }) ;
    const dados = await resposta.json();
    setAlunos([...alunos, {...novoAluno, id: dados.id}]);

    novoAluno.historicoAcademico.forEach(async (periodo) => {
      await fetch('http://localhost:3001/historico', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        aluno_id: dados.id,
        periodo: periodo.periodo,
        trancou: periodo.trancou,
        disciplinas_reprovadas: periodo.disciplinasReprovadas
        })
      });
  });
}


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

const aoLogar = (token, nome) => {
  setTokenCoordenador(token);
  setNomeCoordenador(nome);
  setPaginaAtual('dashboard');
};

const cadastroDepoimento = async (novoDepoimento) => {
  const resposta = await fetch('http://localhost:3001/depoimento', {
    method: 'POST', 
    headers: {
      'Content-Type': 'application/json'
    },  
        body: JSON.stringify(novoDepoimento)
  });
  const dados = await resposta.json();
  setDepoimentos([...depoimentos, { ...novoDepoimento, id: dados.id }]);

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
  if (tabela === 'depoimentos') carregarDepoimentos();
};



return (
  <div style={{  display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#f3f5f7', fontFamily: 'Arial, sans-serif' }}>
      <Menu mudarPagina={mudarPagina} paginaAtual={paginaAtual} coordenadorLogado={!!tokenCoordenador} />


    <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
      {paginaAtual === 'cadastro' && <FormularioAluno aoCadastrar={aoCadastrar} />}
      {paginaAtual === 'dashboard' && (
        <Dashboard
          alunosDash={alunos}
          historicoDash={historico}
          dadosInstitucionaisDash={dadosInstitucionais}
          egressoDash={egresso}
          situacaoDiscenteDash={situacaoDiscente}
          depoimentosDash={depoimentos}
        />
      )}
      {paginaAtual === 'cadastroegresso' && <FormularioEgresso aoCadastrarEgresso={aoCadastrarEgresso} />}
      {paginaAtual === 'login' && <LoginCoordenador aoLogar={aoLogar} />}
      {paginaAtual === 'importar' && <ImportarDados token={tokenCoordenador} />}
      {paginaAtual === 'validar' && tokenCoordenador && <Validar token={tokenCoordenador} aoAtualizar={aoValidar} />}
      {paginaAtual === 'depoimentos' && <Depoimentos cadastroDepoimento={cadastroDepoimento} />}
      {paginaAtual === 'loginUsuario' &&<CadastroUsuario />}
    </div>
  </div>
);
}
