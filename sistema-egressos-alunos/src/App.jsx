import { useState, useEffect } from 'react';
import FormularioAluno from './componentes/formularioAluno';
import Menu from './componentes/menu';
import Dashboard from './componentes/dashboard';


export default function App() {
  const [paginaAtual, setPaginaAtual] = useState('menu');
  const [alunos, setAlunos] = useState([]);
  const [historico, setHistorico] = useState([]);

  useEffect( () => {
    async function fetchData() {
    const resposta = await fetch('http://localhost:3001/alunos');
    const listadeAlunos = await resposta.json();
    setAlunos(listadeAlunos);
  }
    fetchData();
  }, []);

//busca de historico para jogar a rota no dashboard
  useEffect(() => {
    async function fetchHistorico() {
      const resposta = await fetch('http://localhost:3001/historico');
      const listadeHistorico = await resposta.json();
      console.log(listadeHistorico);
      setHistorico(listadeHistorico);
    }
    fetchHistorico();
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


  const mudarPagina = (pagina) => {
    setPaginaAtual(pagina);
  };

  return <div>
    {paginaAtual === 'menu' && <Menu mudarPagina={mudarPagina} />}
    {paginaAtual !== 'menu' && (
      <button className="br-button meu-botao-cadastro" type="button" onClick={() => mudarPagina('menu')} style={{ margin: '16px' }}> ← Voltar</button>
    )}
     <div>
    
    {paginaAtual === 'cadastro' && <FormularioAluno aoCadastrar={aoCadastrar} />}
    {paginaAtual === 'dashboard' && <Dashboard alunosDash={alunos} historicoDash={historico} />}

     </div>
  
  </div>;

  
  
}
