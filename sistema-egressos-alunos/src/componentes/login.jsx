import React, { useState } from 'react';
import './formulario.css';

function LoginCoordenador({ aoLogar }) {
  const [modoCadastro, setModoCadastro] = useState(false);
  const [dados, setDados] = useState({ nome: '', email: '', senha: '' });
  const [erro, setErro] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setErro('');

    try {
      const resposta = await fetch('http://localhost:3001/coordenador/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: dados.email, senha: dados.senha })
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

  const handleCadastro = async (e) => {
    e.preventDefault();
    setErro('');

    try {
      const resposta = await fetch('http://localhost:3001/coordenador/cadastro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        setErro(resultado.erro || 'Erro ao cadastrar.');
        return;
      }

      setModoCadastro(false);
      setErro('Cadastro realizado! Agora faça login.');
    } catch (erro) {
      setErro('Erro de conexão com o servidor.');
    }
  };



  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">
            {modoCadastro ? 'Cadastro de Coordenador' : 'Login do Coordenador'}
          </h2>
          
        </div>

        <form onSubmit={modoCadastro ? handleCadastro : handleLogin} className="formulario-form">

          {modoCadastro && (
            <div>
              <label>Nome: </label>
              <input
                type="text"
                value={dados.nome}
                onChange={(e) => setDados({ ...dados, nome: e.target.value })}
                required
                className="meu-input-customizado"
              />
            </div>
          )}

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

          {erro && <p style={{ color: erro.includes('sucesso') || erro.includes('realizado') ? 'green' : 'red' }}>{erro}</p>}

          <button type="submit" className="br-button btn-custom-cor">
            {modoCadastro ? 'Solicitar Cadastro' : 'Entrar'}
          </button>
        </form>

        <p style={{ marginTop: '16px' }}>
          {modoCadastro ? 'Já tem conta? ' : 'Ainda não tem conta? '}
          <button
            type="button"
            className="br-button btn-custom-cor"
            onClick={() => { setModoCadastro(!modoCadastro); setErro(''); }}
          >
            {modoCadastro ? 'Fazer login' : 'Solicitar Cadastro'}
          </button>
        </p>

      </div>
    </div>
  );
}
export default LoginCoordenador;