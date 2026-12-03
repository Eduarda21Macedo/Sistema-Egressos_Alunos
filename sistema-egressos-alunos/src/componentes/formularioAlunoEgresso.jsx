import React, { useState, useEffect } from 'react';
import './formulario.css';
import Select from 'react-select';
import { API } from '../api';

const ALUNO_INICIAL = {
  nome: '',
  email: '',
  senha: '',
  matricula: '',
  sexo: '',
  dataIngresso: '',
  anoIngresso: '',
  periodoIngresso: '',
  status: 'ATIVO',
  historicoAcademico: [],
  informacaoComplementar: '',
};

const EGRESSO_INICIAL = {
  dataConclusao: '',
  statusEmpregabilidade: '1',
  localizacao: 'NACIONAL',
  cargoAlinhadoArea: 'Sim',
  modalidade: 'PRESENCIAL',
  cargoAtual: '',
  nivelCargo: 'NAOATUA',
};

function FormularioAlunoEgresso({ aoCadastrar }) {
  const [tipoCadastro, setTipoCadastro] = useState('aluno');

  const [aluno, setAluno] = useState({ ...ALUNO_INICIAL });
  const [egresso, setEgresso] = useState({ ...EGRESSO_INICIAL });

  const [periodoAtual, setPeriodoAtual] = useState({
    periodo: '',
    trancou: false,
    disciplinasReprovadas: [],
  });

  const atualizarAluno = (campo, valor) => {
    setAluno((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const atualizarEgresso = (campo, valor) => {
    setEgresso((anterior) => ({
      ...anterior,
      [campo]: valor,
    }));
  };

  const adicionarPeriodo = () => {
    if (!periodoAtual.periodo.trim()) {
      alert('Informe o período acadêmico.');
      return;
    }

    const periodoExiste = aluno.historicoAcademico.some(
      (item) => item.periodo === periodoAtual.periodo.trim()
    );

    if (periodoExiste) {
      alert('Esse período já foi adicionado.');
      return;
    }

    setAluno((anterior) => ({
      ...anterior,
      historicoAcademico: [
        ...anterior.historicoAcademico,
        {
          ...periodoAtual,
          periodo: periodoAtual.periodo.trim(),
          disciplinasReprovadas: [
            ...periodoAtual.disciplinasReprovadas,
          ],
        },
      ],
    }));

    setPeriodoAtual({
      periodo: '',
      trancou: false,
      disciplinasReprovadas: [],
    });
  };

  const removerPeriodo = (periodoRemover) => {
    setAluno((anterior) => ({
      ...anterior,
      historicoAcademico: anterior.historicoAcademico.filter(
        (item) => item.periodo !== periodoRemover
      ),
    }));
  };
  const [disciplinas, setDisciplinas] = useState([]);

  useEffect(() => {
    const buscarDisciplinas = async () => {
      try {
        const resposta = await fetch(`${API}/api/disciplinas`);

        if (!resposta.ok) {
          throw new Error('Erro ao buscar disciplinas');
        }

        const dados = await resposta.json();
        setDisciplinas(dados);
      } catch (erro) {
        console.error('Erro ao carregar disciplinas:', erro);
      }
    };

    buscarDisciplinas();
  }, []);

  const toggleDisciplina = (nome, marcado) => {
    setPeriodoAtual((anterior) => {
      const disciplinas = anterior.disciplinasReprovadas;

      return {
        ...anterior,
        disciplinasReprovadas: marcado
          ? [...disciplinas, nome]
          : disciplinas.filter((disciplina) => disciplina !== nome),
      };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (
      !aluno.nome.trim() ||
      !aluno.email.trim() ||
      !aluno.senha ||
      !aluno.matricula.trim() ||
      !aluno.dataIngresso ||
      !aluno.anoIngresso ||
      !aluno.periodoIngresso.trim()
    ) {
      alert('Preencha todos os campos obrigatórios.');
      return;
    }

    if (aluno.senha.length < 8) {
      alert('A senha deve ter pelo menos 8 caracteres.');
      return;
    }

    if (aluno.matricula.trim().length > 10) {
      alert('A matrícula deve ter no máximo 10 caracteres.');
      return;
    }

    if (tipoCadastro === 'egresso' && !egresso.dataConclusao) {
      alert('Informe a data de conclusão do curso.');
      return;
    }

    if (
      tipoCadastro === 'egresso' &&
      egresso.dataConclusao < aluno.dataIngresso
    ) {
      alert('A conclusão não pode ser anterior ao ingresso no curso.');
      return;
    }

    if (
      tipoCadastro === 'egresso' &&
      egresso.statusEmpregabilidade === '1' &&
      !egresso.cargoAtual.trim()
    ) {
      alert('Informe o cargo atual do egresso empregado.');
      return;
    }

    const payload = {
      tipoCadastro,

      nome: aluno.nome.trim(),
      email: aluno.email.trim(),
      senha: aluno.senha,
      matricula: aluno.matricula.trim(),
      sexo: aluno.sexo || null,
      informacaoComplementar: aluno.informacaoComplementar.trim() || null,

      dataIngresso: aluno.dataIngresso,
      anoIngresso: Number(aluno.anoIngresso),
      periodoIngresso: `${Number(aluno.anoIngresso)}.${aluno.periodoIngresso}`,

      // Egressos são alunos que concluíram o curso.
      // (todo cadastro começa pendente; quem valida é a coordenação, no servidor)
      status:
        tipoCadastro === 'egresso'
          ? 'CONCLUIDO'
          : aluno.status,

      historicoAcademico: aluno.historicoAcademico,

      egresso:
        tipoCadastro === 'egresso'
          ? {
            dataConclusao: egresso.dataConclusao,
            statusEmpregabilidade: Number(
              egresso.statusEmpregabilidade
            ),
            localizacao: egresso.localizacao,
            cargoAlinhadoArea: egresso.cargoAlinhadoArea,
            modalidade:
              egresso.statusEmpregabilidade === '1'
                ? egresso.modalidade
                : null,
            cargoAtual:
              egresso.statusEmpregabilidade === '1'
                ? egresso.cargoAtual.trim()
                : null,
            nivelCargo:
              egresso.statusEmpregabilidade === '1'
                ? egresso.nivelCargo
                : 'NAOATUA',
          }
          : null,
    };

    try {
      // O callback deverá enviar o payload para o backend.
      await aoCadastrar(payload);

      setAluno({ ...ALUNO_INICIAL });
      setEgresso({ ...EGRESSO_INICIAL });

      setPeriodoAtual({
        periodo: '',
        trancou: false,
        disciplinasReprovadas: [],
      });

      setTipoCadastro('aluno');

      alert(
        tipoCadastro === 'aluno'
          ? 'Aluno cadastrado com sucesso!'
          : 'Egresso cadastrado com sucesso!'
      );
    } catch (erro) {
      console.error('Erro ao cadastrar:', erro);

      alert(
        erro.message || 'Não foi possível realizar o cadastro.'
      );
    }
  };

  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">
            Cadastro de Aluno ou Egresso
          </h2>
        </div>

        <form
          onSubmit={handleSubmit}
          className="formulario-form"
        >
          {/* TIPO DE CADASTRO */}

          <div>
            <label
              htmlFor="tipoCadastro"
              className="campo-label"
            >
              Tipo de cadastro:
            </label>

            <select
              id="tipoCadastro"
              value={tipoCadastro}
              onChange={(e) => setTipoCadastro(e.target.value)}
              className="meu-input-customizado"
            >
              <option value="aluno">Aluno</option>
              <option value="egresso">Egresso</option>
            </select>
          </div>

          {/* DADOS DO USUÁRIO */}

          <h3>Dados pessoais e de acesso</h3>

          <div>
            <label htmlFor="nome" className="campo-label">
              Nome:
            </label>

            <input
              id="nome"
              type="text"
              required
              value={aluno.nome}
              onChange={(e) =>
                atualizarAluno('nome', e.target.value)
              }
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label htmlFor="email" className="campo-label">
              Email:
            </label>

            <input
              id="email"
              type="email"
              required
              value={aluno.email}
              onChange={(e) =>
                atualizarAluno('email', e.target.value)
              }
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label htmlFor="senha" className="campo-label">
              Senha:
            </label>

            <input
              id="senha"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={aluno.senha}
              onChange={(e) =>
                atualizarAluno('senha', e.target.value)
              }
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label htmlFor="matricula" className="campo-label">
              Matrícula:
            </label>

            <input
              id="matricula"
              type="text"
              required
              maxLength={10}
              value={aluno.matricula}
              onChange={(e) =>
                atualizarAluno('matricula', e.target.value)
              }
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label htmlFor="sexo" className="campo-label">
              Sexo:
            </label>

            <select
              id="sexo"
              value={aluno.sexo}
              onChange={(e) =>
                atualizarAluno('sexo', e.target.value)
              }
              className="meu-input-customizado"
            >
              <option value="">Não informado</option>
              <option value="Feminino">Feminino</option>
              <option value="Masculino">Masculino</option>
              <option value="Outro">Outro</option>
            </select>
          </div>

          {/* DADOS ACADÊMICOS COMUNS */}

          <h3>Dados acadêmicos</h3>

          <div>
            <label
              htmlFor="dataIngresso"
              className="campo-label"
            >
              Data de ingresso no curso:
            </label>

            <input
              id="dataIngresso"
              type="date"
              required
              value={aluno.dataIngresso}
              onChange={(e) =>
                atualizarAluno('dataIngresso', e.target.value)
              }
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label
              htmlFor="anoIngresso"
              className="campo-label"
            >
              Ano de ingresso:
            </label>

            <input
              id="anoIngresso"
              type="number"
              required
              min="1900"
              max="2100"
              value={aluno.anoIngresso}
              onChange={(e) =>
                atualizarAluno('anoIngresso', e.target.value)
              }
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label
              htmlFor="periodoIngresso"
              className="campo-label"
            >
              Período de ingresso:
            </label>

            {/* só o semestre; o ano vem do campo acima (vai como ANO.PERÍODO, ex.: 2026.1) */}
            <select
              id="periodoIngresso"
              required
              value={aluno.periodoIngresso}
              onChange={(e) =>
                atualizarAluno('periodoIngresso', e.target.value)
              }
              className="meu-input-customizado"
            >
              <option value="">Selecione</option>
              <option value="1">1º semestre</option>
              <option value="2">2º semestre</option>
            </select>
          </div>

          {tipoCadastro === 'aluno' && (
            <>
              <div>
                <label htmlFor="status" className="campo-label">
                  Status acadêmico:
                </label>

                <select
                  id="status"
                  value={aluno.status}
                  onChange={(e) =>
                    atualizarAluno('status', e.target.value)
                  }
                  className="meu-input-customizado"
                >
                  <option value="ATIVO">Ativo</option>
                  <option value="TRANCADO">Trancado</option>
                  <option value="JUBILADO">Jubilado</option>
                  <option value="EVADIDO">Evadido</option>
                  <option value="DESLIGADO">Desligado</option>
                  <option value="ABANDONO">Abandono</option>
                </select>
              </div>

              {/* HISTÓRICO ACADÊMICO */}

              <h3>Histórico acadêmico</h3>

              <div>
                <label
                  htmlFor="periodoAtual"
                  className="campo-label"
                >
                  Período cursado:
                </label>

                <input
                  id="periodoAtual"
                  type="text"
                  maxLength={10}
                  placeholder="Ex.: 2026.1"
                  value={periodoAtual.periodo}
                  onChange={(e) =>
                    setPeriodoAtual((anterior) => ({
                      ...anterior,
                      periodo: e.target.value,
                    }))
                  }
                  className="meu-input-customizado"
                />
              </div>

              <div>
                <label
                  htmlFor="trancou"
                  className="campo-label"
                >
                  Trancou o período?
                </label>

                <select
                  id="trancou"
                  value={periodoAtual.trancou ? 'sim' : 'nao'}
                  onChange={(e) =>
                    setPeriodoAtual((anterior) => ({
                      ...anterior,
                      trancou: e.target.value === 'sim',
                    }))
                  }
                  className="meu-input-customizado"
                >
                  <option value="nao">Não</option>
                  <option value="sim">Sim</option>
                </select>
              </div>


              <div>
                <label className="campo-label">
                  Disciplinas Reprovadas:
                </label>

                <Select
                  isMulti
                  isSearchable
                  placeholder="Digite o nome da disciplina..."
                  noOptionsMessage={() => "Nenhuma disciplina encontrada"}
                  options={disciplinas.map((disciplina) => ({
                    value: disciplina.nome_componente,
                    label: disciplina.nome_componente
                  }))}
                  value={periodoAtual.disciplinasReprovadas.map((nome) => ({
                    value: nome,
                    label: nome
                  }))}
                  onChange={(opcoes) => {
                    const selecionadas = opcoes
                      ? opcoes.map((opcao) => opcao.value)
                      : [];

                    periodoAtual.disciplinasReprovadas.forEach((nome) => {
                      if (!selecionadas.includes(nome)) {
                        toggleDisciplina(nome, false);
                      }
                    });

                    selecionadas.forEach((nome) => {
                      if (!periodoAtual.disciplinasReprovadas.includes(nome)) {
                        toggleDisciplina(nome, true);
                      }
                    });
                  }}
                  styles={{
                    control: (base, state) => ({
                      ...base,
                      minHeight: '40px',
                      borderRadius: '4px',
                      borderColor: state.isFocused ? '#1351b4' : '#888',
                      boxShadow: 'none',
                      '&:hover': {
                        borderColor: '#1351b4'
                      }
                    }),
                    menu: (base) => ({
                      ...base,
                      zIndex: 9999
                    }),
                    multiValue: (base) => ({
                      ...base,
                      backgroundColor: '#e8f0ff'
                    }),
                    multiValueLabel: (base) => ({
                      ...base,
                      color: '#1351b4'
                    })
                  }}
                />
              </div>

              <div>
                <button
                  type="button"
                  className="br-button btn-custom-cor"
                  onClick={adicionarPeriodo}
                >
                  Adicionar período
                </button>
              </div>

              {aluno.historicoAcademico.length > 0 && (
                <div>
                  <h4>Períodos adicionados</h4>

                  {aluno.historicoAcademico.map((periodo) => (
                    <div
                      key={periodo.periodo}
                      className="periodo-item"
                    >
                      <p>
                        <strong>Período:</strong>{' '}
                        {periodo.periodo}
                      </p>

                      <p>
                        <strong>Trancou:</strong>{' '}
                        {periodo.trancou ? 'Sim' : 'Não'}
                      </p>
                      <p>
                        <strong>Disciplinas reprovadas:</strong>{' '}
                        {periodo.disciplinasReprovadas.length > 0
                          ? periodo.disciplinasReprovadas.join(', ')
                          : 'Nenhuma'}
                      </p>



                      <button
                        type="button"
                        className="br-button btn-custom-cor"
                        onClick={() =>
                          removerPeriodo(periodo.periodo)
                        }
                      >
                        Remover período
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {/* CAMPOS ESPECÍFICOS DE EGRESSO */}

          {tipoCadastro === 'egresso' && (
            <>
              <h3>Dados de conclusão e empregabilidade</h3>

              <div>
                <label
                  htmlFor="dataConclusao"
                  className="campo-label"
                >
                  Data de conclusão do curso:
                </label>

                <input
                  id="dataConclusao"
                  type="date"
                  required
                  min={aluno.dataIngresso || undefined}
                  value={egresso.dataConclusao}
                  onChange={(e) =>
                    atualizarEgresso(
                      'dataConclusao',
                      e.target.value
                    )
                  }
                  className="meu-input-customizado"
                />
              </div>

              <div>
                <label
                  htmlFor="empregabilidade"
                  className="campo-label"
                >
                  Situação de empregabilidade:
                </label>

                <select
                  id="empregabilidade"
                  value={egresso.statusEmpregabilidade}
                  onChange={(e) =>
                    atualizarEgresso(
                      'statusEmpregabilidade',
                      e.target.value
                    )
                  }
                  className="meu-input-customizado"
                >
                  <option value="1">Empregado</option>
                  <option value="0">Desempregado</option>
                </select>
              </div>



              {egresso.statusEmpregabilidade === '1' && (
                <>
                  <div>
                    <label
                      htmlFor="cargoAtual"
                      className="campo-label"
                    >
                      Cargo atual:
                    </label>

                    <input
                      id="cargoAtual"
                      type="text"
                      required
                      maxLength={100}
                      value={egresso.cargoAtual}
                      onChange={(e) =>
                        atualizarEgresso(
                          'cargoAtual',
                          e.target.value
                        )
                      }
                      className="meu-input-customizado"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="nivelCargo"
                      className="campo-label"
                    >
                      Nível do cargo:
                    </label>

                    <select
                      id="nivelCargo"
                      value={egresso.nivelCargo}
                      onChange={(e) =>
                        atualizarEgresso(
                          'nivelCargo',
                          e.target.value
                        )
                      }
                      className="meu-input-customizado"
                    >
                      <option value="NAOATUA">
                        Não atua na área de TI
                      </option>
                      <option value="ESTAGIO">Estágio</option>
                      <option value="JUNIOR">Júnior</option>
                      <option value="PLENO">Pleno</option>
                      <option value="SENIOR">Sênior</option>
                      <option value="GERENCIA">Gerência</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="modalidade"
                      className="campo-label"
                    >
                      Modalidade de trabalho:
                    </label>

                    <select
                      id="modalidade"
                      value={egresso.modalidade}
                      onChange={(e) =>
                        atualizarEgresso(
                          'modalidade',
                          e.target.value
                        )
                      }
                      className="meu-input-customizado"
                    >
                      <option value="PRESENCIAL">
                        Presencial
                      </option>
                      <option value="REMOTO">Remoto</option>
                      <option value="HIBRIDO">Híbrido</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="localizacao"
                      className="campo-label"
                    >
                      Localização do emprego:
                    </label>

                    <select
                      id="localizacao"
                      value={egresso.localizacao}
                      onChange={(e) =>
                        atualizarEgresso(
                          'localizacao',
                          e.target.value
                        )
                      }
                      className="meu-input-customizado"
                    >
                      <option value="NACIONAL">Nacional</option>
                      <option value="INTERNACIONAL">
                        Internacional
                      </option>
                    </select>
                  </div>


                  <div>
                    <label
                      htmlFor="cargoAlinhadoArea"
                      className="campo-label"
                    >
                      Cargo alinhado à área de formação?
                    </label>

                    <select
                      id="cargoAlinhadoArea"
                      value={egresso.cargoAlinhadoArea}
                      onChange={(e) =>
                        atualizarEgresso(
                          'cargoAlinhadoArea',
                          e.target.value
                        )
                      }
                      className="meu-input-customizado"
                    >
                      <option value="Sim">Sim</option>
                      <option value="Não">Não</option>
                    </select>
                  </div>
                </>
              )}
            </>
          )}

          {/* PERGUNTA FINAL */}

          <div>
            <label
              htmlFor="informacaoComplementar"
              className="campo-label"
            >
              Há alguma informação complementar que não foi contemplada neste formulário? (opcional)
            </label>

            <textarea
              id="informacaoComplementar"
              rows={4}
              maxLength={2000}
              value={aluno.informacaoComplementar}
              onChange={(e) =>
                atualizarAluno('informacaoComplementar', e.target.value)
              }
              placeholder="Ex.: outra formação, pausa no curso, situação que queira registrar..."
              className="meu-input-customizado"
              style={{ resize: 'vertical', minHeight: 96 }}
            />
            <small style={{ color: '#666' }}>
              {aluno.informacaoComplementar.length}/2000
            </small>
          </div>

          <button
            type="submit"
            className="br-button btn-custom-cor"
          >
            {tipoCadastro === 'aluno'
              ? 'Cadastrar aluno'
              : 'Cadastrar egresso'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default FormularioAlunoEgresso;