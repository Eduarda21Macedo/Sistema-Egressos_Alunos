import React, { useState } from 'react';
import './formulario.css';

const LIMITE = 1000;

function Depoimentos({ cadastroDepoimento, logado, irParaLogin }) {
  const [texto, setTexto] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensagem('');
    setSucesso(false);

    if (!texto.trim()) {
      setMensagem('Escreva o seu depoimento.');
      return;
    }

    setEnviando(true);
    try {
      const resultado = await cadastroDepoimento(texto.trim());
      setSucesso(true);
      setMensagem(resultado.mensagem || 'Depoimento publicado!');
      setTexto('');
    } catch (erro) {
      setMensagem(erro.message || 'Não foi possível enviar o depoimento.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Depoimentos</h2>
        </div>

        {!logado ? (
          <div className="formulario-form">
            <p style={{ margin: 0 }}>Faça login para enviar um depoimento.</p>
            <button type="button" className="br-button btn-custom-cor" onClick={irParaLogin}>
              Fazer login
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="formulario-form">
            <div>
              <label>Depoimento:</label>
              <textarea
                value={texto}
                onChange={(e) => setTexto(e.target.value)}
                maxLength={LIMITE}
                rows={6}
                required
                className="meu-input-customizado"
              />
              <small style={{ color: '#666' }}>{texto.length}/{LIMITE}</small>
            </div>

            {mensagem && (
              <p style={{ margin: 0, color: sucesso ? 'green' : 'red' }}>{mensagem}</p>
            )}

            <button className="br-button btn-custom-cor" type="submit" disabled={enviando}>
              {enviando ? 'Enviando...' : 'Publicar depoimento'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default Depoimentos;
