import React, { useState } from 'react';
import { calcularPeriodoIngresso } from '../utils/periodo';
import './formularioAluno.css';
function FormularioAluno({ aoCadastrar }) {
  const [aluno, setAluno] = useState({
    nome: '',
    matricula: '',
    status: 'ativo',
    dataIngresso: '',
    dataConclusao: '',
    historicoAcademico: [],
    periodo_ingresso: '',
  });

  
  const [periodoAtual,setPeriodoAtual] = useState({
    periodo: '',
    trancou : false,
    disciplinasReprovadas:[]
  });

  const adicionarPeriodo = () => {
  setAluno({ ...aluno, historicoAcademico: [...aluno.historicoAcademico, periodoAtual] });
  setPeriodoAtual({ periodo: '', trancou: false , disciplinasReprovadas: [] });
  };


  const handleSubmit = (e) => {
    e.preventDefault();
    if (!aluno.nome || !aluno.matricula || !aluno.status || !aluno.dataIngresso ) {
      alert('Existe campos vazios!');
      return;
    }else if(aluno.status === 'formado' && !aluno.dataConclusao){
      alert('Data de conclusão é obrigatória para alunos formados!');
      return;
    }

    const periodoIngresso = calcularPeriodoIngresso(aluno.dataIngresso);
    const alunoNovo = { ...aluno, periodo_ingresso: periodoIngresso };
    console.log("objeto que vai pro backend:", alunoNovo);

    aoCadastrar(alunoNovo);
    setAluno({ nome: '', matricula: '', status: 'ativo' , dataIngresso: '', dataConclusao: '', historicoAcademico: [] , periodo_ingresso: ''});
  };


  
  return (
 <div className="formulario-container">      {/* ← Div 1, a nova, envolvendo tudo */}
  <div className="br-card formulario-card">  {/* card do design system */}
    <div className="card-header">
      <h2 className="text-weight-bold text-up-01 m-0">Cadastro de Aluno</h2>
    </div>


  <div className="card-content"></div>
    <form onSubmit={handleSubmit} className="formulario-form">
     
        <div> 
        <label>Nome: </label>
        <input 
          type="text" 
          value={aluno.nome}
          onChange={(e) => setAluno({ ...aluno, nome: e.target.value })}
        />
      </div>


      <div>
        <label>Matrícula: </label>
        <input 
          type="text" 
          value={aluno.matricula}
          onChange={(e) => setAluno({ ...aluno, matricula: e.target.value })}
        />
      </div>

      <div>
        <label>Status: </label>
        <select 
          value={aluno.status}
          onChange={(e) => setAluno({ ...aluno, status: e.target.value })}
        >
          <option value="ativo">Ativo</option>
          <option value="formado">Formado</option>
          <option value="evadido">Evadido</option>
        </select>
      </div>

      <div>
        <label>Data de Ingresso: </label>
        <input
          type="date"
          value={aluno.dataIngresso}
          onChange={(e) => setAluno({ ...aluno, dataIngresso: e.target.value })}
        />
      </div>

      <div>
        <label>Data de Conclusão: </label>
        <input
          type="date"
          value={aluno.dataConclusao}
          onChange={(e) => setAluno({ ...aluno, dataConclusao: e.target.value })}
          disabled={aluno.status !== 'formado'}
        />
      </div>

      <div>
        <label>Período Atual: </label>
        <input
          type="text"
          value={periodoAtual.periodo}
          onChange={(e) => setPeriodoAtual({ ...periodoAtual, periodo: e.target.value })}
        />
      </div>

      <div>
      <label>Trancou:</label>
      <input
        type="checkbox"
        checked={periodoAtual.trancou ? true : false}
        onChange={(e) => setPeriodoAtual({ ...periodoAtual, trancou: e.target.checked})}
       />
       </div>

       <div>
        <label>Disciplinas Reprovadas: </label>
        <br />
        <label>Cálculo</label>
        <input
          type="checkbox"
          checked={periodoAtual.disciplinasReprovadas.includes('Cálculo')}
          onChange={(e) => {
            const disciplinasReprovadas = e.target.checked
              ? [...periodoAtual.disciplinasReprovadas, 'Cálculo']
              : periodoAtual.disciplinasReprovadas.filter((d) => d !== 'Cálculo');
            setPeriodoAtual({ ...periodoAtual, disciplinasReprovadas });
          }}
        />
        <br />
        <label>Algoritmos</label>
        <input
          type="checkbox"
          checked={periodoAtual.disciplinasReprovadas.includes('Algoritmos')}
          onChange={(e) => {
            const disciplinasReprovadas = e.target.checked
              ? [...periodoAtual.disciplinasReprovadas, 'Algoritmos']
              : periodoAtual.disciplinasReprovadas.filter((d) => d !== 'Algoritmos');
            setPeriodoAtual({ ...periodoAtual, disciplinasReprovadas });
          }}
        />
        <br />
        <label>Estrutura de Dados</label>
        <input
          type="checkbox"
          checked={periodoAtual.disciplinasReprovadas.includes('Estrutura de Dados')}
          onChange={(e) => {
            const disciplinasReprovadas = e.target.checked
              ? [...periodoAtual.disciplinasReprovadas, 'Estrutura de Dados']
              : periodoAtual.disciplinasReprovadas.filter((d) => d !== 'Estrutura de Dados');
            setPeriodoAtual({ ...periodoAtual, disciplinasReprovadas });
          }}
        />
      </div>
      <div>
      {aluno.historicoAcademico.map((periodo) => (
      <div key={periodo.periodo}>
      <p>Trancou: {periodo.trancou ? 'Sim' : 'Não'}</p>
      <p>Disciplinas Reprovadas:</p>
      {periodo.disciplinasReprovadas.map((disciplina) => (
        <p key={disciplina}>{disciplina}</p>
      ))}
      </div>
      ))}
      </div>

      <button type="button" onClick={adicionarPeriodo}>Adicionar Período</button>
      <button type="submit">Cadastrar Aluno</button>
    </form>
</div>
</div>
  );
}

export default FormularioAluno;