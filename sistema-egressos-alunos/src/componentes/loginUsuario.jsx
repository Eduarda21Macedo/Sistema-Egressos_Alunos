import React, { useState } from 'react';
import './formulario.css';

const API = 'http://localhost:3001';

// Login de aluno, egresso ou coordenador (mesma tela, o servidor descobre o papel).
function LoginUsuario({ mudarPagina, aoLogarUsuario }) {
  const [dados, setDados] = useState({ email: '', senha: '' });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErro('');
    setEnviando(true);

    try {
      const resposta = await fetch(`${API}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados),
      });
      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        setErro(resultado.erro || `Erro ao fazer login (código ${resposta.status}).`);
        return;
      }

      aoLogarUsuario({
        token: resultado.token,
        nome: resultado.nome,
        papel: resultado.papel,
        validacao: resultado.validacao,
      });
    } catch (e) {
      setErro('Erro de conexão com o servidor.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Login</h2>
        </div>

        <form onSubmit={handleSubmit} className="formulario-form">
          <div>
            <label>Email:</label>
            <input
              type="email"
              value={dados.email}
              onChange={(e) => setDados({ ...dados, email: e.target.value })}
              required
              className="meu-input-customizado"
            />
          </div>

          <div>
            <label>Senha:</label>
            <input
              type="password"
              value={dados.senha}
              onChange={(e) => setDados({ ...dados, senha: e.target.value })}
              required
              className="meu-input-customizado"
            />
          </div>

          {erro && <p style={{ margin: 0, color: 'red' }}>{erro}</p>}

          <button type="submit" className="br-button btn-custom-cor" disabled={enviando}>
            {enviando ? 'Entrando...' : 'Entrar'}
          </button>
          <button
            className={`br-button btn-custom-cor `}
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

export default LoginUsuario;
