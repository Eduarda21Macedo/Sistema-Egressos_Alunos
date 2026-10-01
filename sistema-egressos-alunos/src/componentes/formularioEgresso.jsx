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
        modalidade:'presencial',
        nivel_cargo :'Não atua na área de TI',
        localizacao: 'Nacional',
        cargo_alinhado_area: 'Sim'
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
      modalidade:egresso.modalidade,
      nivel_cargo:egresso.nivel_cargo,
      localizacao:egresso.localizacao,
      cargo_alinhado_area:egresso.cargo_alinhado_area
    };
    
    aoCadastrarEgresso(novoEgresso);
    setEgresso({nome: '', matricula: '', status: 'empregado', dataIngresso: '',  dataConclusao: '',  cargo_atual: '', 
    modalidade: 'presencial',nivel_cargo : 'Não atua na área de TI',localizacao: 'Nacional', cargo_alinhado_area: 'Sim'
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
                        value={egresso.cargo_atual}
                        onChange={(e) => setEgresso({ ...egresso, cargo_atual: e.target.value })}
                        disabled={egresso.status !== 'empregado'}
                    />
                </div>


                <label>Nivel do Cargo: </label>
                    <select
            
                    
                        value={egresso.nivel_cargo}
                        onChange={(e) => setEgresso({ ...egresso, nivel_cargo: e.target.value })}
                        disabled={egresso.status !== 'empregado'} 
                        >
                        <option value="Não atua na área de TI">Não atua na área de TI</option>
                        <option value="Estágio">Estágio</option>
                        <option value="Júnior">Júnior</option>
                        <option value="Pleno">Pleno</option>
                        <option value="Sênior">Sênior</option>
                         <option value="Gerência">Gerência</option>
                    </select>

                    <div>
                    <label>Modalidade: </label>
                    <select
                        value={egresso.modalidade}
                        onChange={(e) => setEgresso({ ...egresso, modalidade: e.target.value })}
                        disabled={egresso.status !== 'empregado'}
                    >
                        <option value="remoto">Remoto</option>
                        <option value="presencial">Presencial</option>
                         <option value="hibrido">Hibrido</option>
                    </select>
                </div>
                

                
                    <div>
                    <label>Localização: </label>
                    <select
                        value={egresso.localizacao}
                        onChange={(e) => setEgresso({ ...egresso, localizacao: e.target.value })}
                        disabled={egresso.status !== 'empregado'}
                    >
                        <option value="Nacional">Nacional</option>
                        <option value="Internacional">Internacional</option>
                        
                    </select>
                </div>

                 <div>
                    <label>Cargo está alinhado com área?: </label>
                    <select
                        value={egresso.cargo_alinhado_area}
                        onChange={(e) => setEgresso({ ...egresso, cargo_alinhado_area: e.target.value })}
                        disabled={egresso.status !== 'empregado'}
                    >
                        <option value="Sim">Sim</option>
                        <option value="Não">Não</option>
                    </select>
                </div>

                <button type="submit">Cadastrar Egresso</button>
            </form>

        </div>
    </div>


)
}
export default FormularioEgresso;
