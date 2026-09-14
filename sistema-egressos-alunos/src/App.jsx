import { useState, useEffect } from 'react';
import FormularioAluno from './componentes/formularioAluno';
import Menu from './componentes/menu';
import Dashboard from './componentes/dashboard';


export default function App() {
  const [paginaAtual, setPaginaAtual] = useState('menu');
    const [alunos, setAlunos] = useState([]);

  useEffect( () => {
    async function fetchData() {
    const aquivosSalvos = await getDocs(collection(db, 'alunos'));
    const listadeAlunos = aquivosSalvos.docs.map((doc) => doc.data());
    setAlunos(listadeAlunos);
  }
    fetchData();
  }, []);

  const aoCadastrar = async (novoAluno) => {
    console.log(novoAluno);
    await fetch ('http://localhost:3001/alunos',{
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(novoAluno)
    }) ;
    setAlunos([...alunos, novoAluno]);
  };

  const mudarPagina = (pagina) => {
    setPaginaAtual(pagina);
  };

  return <div>
    <Menu mudarPagina={mudarPagina} />
     {paginaAtual === 'cadastro' && <FormularioAluno aoCadastrar={aoCadastrar} />}
     {paginaAtual === 'dashboard' && <Dashboard  alunosDash = {alunos} />}
     <p>Alunos cadastrados: {alunos.length}</p>
     
  </div>;

  
  
}
