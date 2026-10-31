import React, { useState } from 'react';
import './formulario.css';

// Login do coordenador. Coordenador novo é criado por outro coordenador
// (POST /coordenador/cadastro) ou por scripts/criarCoordenador.js.
function LoginCoordenador({mudarPagina, aoLogar }) {
  const [dados, setDados] = useState({ email: '', senha: '' });
  const [erro, setErro] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErro('');

    try {
      const resposta = await fetch('http://localhost:3001/coordenador/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        setErro(resultado.erro || 'Erro ao fazer login.');
        return;
      }

      aoLogar(resultado.token, resultado.nome);
    } catch (erro) {
      setErro('Erro de conexão com o servidor.');
    }
  };

  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Login do Coordenador</h2>
        </div>

        <form onSubmit={handleLogin} className="formulario-form">
          <div>
            <label>Email: </label>
            <input
              type="email"
              value={dados.email}
              onChange={(e) => setDados({ ...dados, email: e.target.value })}
              required
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label>Senha: </label>
            <input
              type="password"
              value={dados.senha}
              onChange={(e) => setDados({ ...dados, senha: e.target.value })}
              required
              className="meu-input-customizado"
            />
          </div>

          {erro && <p style={{ margin: 0, color: 'red' }}>{erro}</p>}

          <button type="submit" className="br-button btn-custom-cor">
            Entrar
          </button>
          <button
            className={`br-button btn-custom-cor   ${paginaAtual === 'dashboard' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`}
            type="button"
            onClick={() => mudarPagina('cadastro')}
          >
          Cadastro Aluno Egresso
          </button>
        </form>
      </div>
    </div>
  );
}
export default LoginCoordenador;
