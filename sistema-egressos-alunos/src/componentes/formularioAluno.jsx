import React, { useState } from 'react';
import { calcularPeriodoIngresso } from '../utils/periodo';
import './formulario.css';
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


  const [periodoAtual, setPeriodoAtual] = useState({
    periodo: '',
    trancou: false,
    disciplinasReprovadas: []
  });

  const adicionarPeriodo = () => {
    setAluno({ ...aluno, historicoAcademico: [...aluno.historicoAcademico, periodoAtual] });
    setPeriodoAtual({ periodo: '', trancou: false, disciplinasReprovadas: [] });
  };


  const handleSubmit = (e) => {
    e.preventDefault();
    if (!aluno.nome || !aluno.matricula || !aluno.status || !aluno.dataIngresso) {
      alert('Existe campos vazios!');
      return;
    } else if (aluno.status === 'formado' && !aluno.dataConclusao) {
      alert('Data de conclusão é obrigatória para alunos formados!');
      return;
    }

    const periodoIngresso = calcularPeriodoIngresso(aluno.dataIngresso);
    const alunoNovo = { ...aluno, periodo_ingresso: periodoIngresso };
    console.log("objeto que vai pro backend:", alunoNovo);

    aoCadastrar(alunoNovo);
    setAluno({ nome: '', matricula: '', status: 'ativo', dataIngresso: '', dataConclusao: '', historicoAcademico: [], periodo_ingresso: '' });
  };



  const DISCIPLINAS = ['Cálculo', 'Algoritmos', 'Estrutura de Dados'];

  const toggleDisciplina = (nome, marcado) => {
    const atuais = periodoAtual.disciplinasReprovadas;
    const disciplinasReprovadas = marcado
      ? [...atuais, nome]
      : atuais.filter((d) => d !== nome);
    setPeriodoAtual({ ...periodoAtual, disciplinasReprovadas });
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
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}  >Nome: </label>
            <input
              type="text"
              value={aluno.nome}
              onChange={(e) => setAluno({ ...aluno, nome: e.target.value })}
              className="meu-input-customizado"
            />
          </div>


          <div>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}  >Matrícula: </label>
            <input
              type="text"
              value={aluno.matricula}
              onChange={(e) => setAluno({ ...aluno, matricula: e.target.value })}
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}  >Status: </label>
            <select
              value={aluno.status}
              onChange={(e) => setAluno({ ...aluno, status: e.target.value })}
              className="meu-input-customizado"
            >
              <option value="ativo">Ativo</option>
              <option value="formado">Formado</option>
              <option value="evadido">Evadido</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}  >Data de Ingresso: </label>
            <input
              type="date"
              value={aluno.dataIngresso}
              onChange={(e) => setAluno({ ...aluno, dataIngresso: e.target.value })}
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}  >Data de Conclusão: </label>
            <input
              type="date"
              value={aluno.dataConclusao}
              onChange={(e) => setAluno({ ...aluno, dataConclusao: e.target.value })}
              disabled={aluno.status !== 'formado'}
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}  >Período Atual: </label>
            <input
              type="text"
              value={periodoAtual.periodo}
              onChange={(e) => setPeriodoAtual({ ...periodoAtual, periodo: e.target.value })}
              className="meu-input-customizado"
            />
          </div>


          <div>
          <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>
            Trancou:
          </label>
          <select
            value={periodoAtual.trancou ? 'sim' : 'nao'}
            onChange={(e) =>
              setPeriodoAtual({ ...periodoAtual, trancou: e.target.value === 'sim' })
            }
            className="meu-input-customizado"
          >
            <option value="nao">Não</option>
            <option value="sim">Sim</option>
          </select>
        </div>



          <div>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 'bold' }}>
              Disciplinas Reprovadas:
            </label>
            {DISCIPLINAS.map((nome) => (
              <div key={nome}>
                <label>
                  <input
                    type="checkbox"
                    checked={periodoAtual.disciplinasReprovadas.includes(nome)}
                    onChange={(e) => toggleDisciplina(nome, e.target.checked)}
                  />
                  {' '}{nome}
                </label>
              </div>
            ))}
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

          <button className={`br-button btn-custom-cor`} onClick={adicionarPeriodo}>
            Adicionar Período
          </button>
          <button className={`br-button btn-custom-cor`} type="submit">
            Cadastrar Aluno
          </button>
        </form>
      </div>
    </div>
  );
}

export default FormularioAluno;