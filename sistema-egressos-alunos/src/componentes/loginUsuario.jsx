import React, { useState } from 'react';

const estadoInicial = {
  nome: '',
  matricula: '',
  email: '',
  senha: ''
};

function CadastroUsuario() {
  const [dados, setDados] = useState(estadoInicial);
  const [mensagem, setMensagem] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const atualizar = (campo, valor) => {
    setDados({ ...dados, [campo]: valor });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensagem('');
    setSucesso(false);

    // Validação simples dos campos obrigatórios
    if (!dados.nome || !dados.matricula || !dados.email || !dados.senha) {
      setMensagem('Por favor, preencha todos os campos.');
      return;
    }

    setEnviando(true);

    try {
      const resposta = await fetch('http://localhost:3001/alunos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });

      let resultado = {};
      try {
        resultado = await resposta.json();
      } catch (e) {
        // Trata respostas sem formato JSON
      }

      if (!resposta.ok) {
        setMensagem(resultado.erro || `Erro ao cadastrar (código ${resposta.status}).`);
        return;
      }

      setSucesso(true);
      setMensagem('Usuário cadastrado com sucesso!');
      setDados(estadoInicial);
    } catch (erro) {
      setMensagem('Erro de conexão com o servidor.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Cadastro de Usuário</h2>
        </div>

        <form onSubmit={handleSubmit} className="formulario-form">
          <div>
            <label>Nome: </label>
            <input
              type="text"
              value={dados.nome}
              onChange={(e) => atualizar('nome', e.target.value)}
              required
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label>Email: </label>
            <input
              type="email"
              value={dados.email}
              onChange={(e) => atualizar('email', e.target.value)}
              required
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label>Senha: </label>
            <input
              type="password"
              value={dados.senha}
              onChange={(e) => atualizar('senha', e.target.value)}
              required
              className="meu-input-customizado"
            />
          </div>

          {mensagem && (
            <p style={{ color: sucesso ? 'green' : 'red' }}>{mensagem}</p>
          )}

          <button type="submit" className="br-button btn-custom-cor" disabled={enviando}>
            {enviando ? 'Enviando...' : 'Cadastrar'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default CadastroUsuario;