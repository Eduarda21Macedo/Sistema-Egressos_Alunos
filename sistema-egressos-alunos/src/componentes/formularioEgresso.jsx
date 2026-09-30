import React, { useState } from 'react';
import './formulario.css';

function FormularioEgresso({ aoCadastrarEgresso }) {
    const [egresso, setEgresso] = useState({
        nome: '',
        matricula: '',
        status: 'empregado',
        dataIngresso: '',
        dataConclusao: '',
        cargo_atual: '',
        modalidade:'presencial'
    });


const handleSubmit = (e) => {
    e.preventDefault();

    const novoEgresso = {
      nome: egresso.nome,
      matricula: egresso.matricula,
      status:egresso.status,
      dataIngresso:egresso.dataIngresso, 
      dataConclusao:egresso.dataConclusao,
      cargo_atual:egresso.cargo_atual, 
      modalidade:egresso.modalidade
    };
    
    aoCadastrarEgresso(novoEgresso);
    setEgresso({nome: '', matricula: '', status: 'empregado', dataIngresso: '',  dataConclusao: '',  cargo_atual: '',  modalidade: 'presencial'
    });
  };


return (
    <div className="formulario-container">
        <div className="br-card formulario-card">
            <div className="card-header">
                <h2 className="text-weight-bold text-up-01 m-0">Cadastro de Egresso</h2>
            </div>

            <div className="card-content"></div>

            <form onSubmit={handleSubmit} className="formulario-form">

                <div>
                    <label>Nome: </label>
                    <input
                        type="text"
                        value={egresso.nome}
                        onChange={(e) => setEgresso({ ...egresso, nome: e.target.value })}
                    />
                </div>


                <div>
                    <label>Matrícula: </label>
                    <input
                        type="text"
                        value={egresso.matricula}
                        onChange={(e) => setEgresso({ ...egresso, matricula: e.target.value })}
                    />
                </div>

                <div>
                    <label>Status: </label>
                    <select
                        value={egresso.status}
                        onChange={(e) => setEgresso({ ...egresso, status: e.target.value })}
                    >
                        <option value="empregado">Empregado</option>
                        <option value="desempregado">Desempregado</option>
                    </select>
                </div>

                <div>
                    <label>Data de Ingresso no Emprego: </label>
                    <input
                        type="date"
                        value={egresso.dataIngresso}
                        onChange={(e) => setEgresso({ ...egresso, dataIngresso: e.target.value })}
                        disabled={egresso.status !== 'empregado'}
                    />
                </div>

                <div>
                    <label>Data de Conclusão de Curso: </label>
                    <input
                        type="date"
                        value={egresso.dataConclusao}
                        onChange={(e) => setEgresso({ ...egresso, dataConclusao: e.target.value })}
                        
                    />
                </div>
                
                  <div>
                    <label>Cargo Atual: </label>
                    <input
                        type="text"
                        value={egresso.cargo}
                        onChange={(e) => setEgresso({ ...egresso, cargo_atual: e.target.value })}
                        disabled={egresso.status !== 'empregado'}
                    />
                </div>

                                <div>
                    <label>Modalidade: </label>
                    <select
                        value={egresso.status}
                        onChange={(e) => setEgresso({ ...egresso, status: e.target.value })}
                        disabled={egresso.status !== 'empregado'}
                    >
                        <option value="remoto">Remoto</option>
                        <option value="presencial">Presencial</option>
                         <option value="hibrido">Hibrido</option>
                    </select>
                </div>


                <button type="submit">Cadastrar Egresso</button>
            </form>

        </div>
    </div>


)
}
export default FormularioEgresso;
