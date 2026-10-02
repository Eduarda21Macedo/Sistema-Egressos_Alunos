import React, { useState } from 'react';
import './formulario.css';

function ImportarDados({ token }) {
  const [arquivo, setArquivo] = useState(null);
  const [mensagem, setMensagem] = useState('');
  const [carregando, setCarregando] = useState(false);

  const handleArquivoSelecionado = (e) => {
    setArquivo(e.target.files[0]);
    setMensagem('');
  };

  const handleEnviar = async (e) => {
    e.preventDefault();

    if (!arquivo) {
      setMensagem('Selecione um arquivo antes de enviar.');
      return;
    }

    setCarregando(true);
    setMensagem('');

    const formData = new FormData();
    formData.append('arquivo', arquivo);

    try {
      const resposta = await fetch('http://localhost:3001/dadosinstitucional', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const resultado = await resposta.json();

      if (!resposta.ok) {
        setMensagem(resultado.erro || 'Erro ao importar arquivo.');
      } else {
        setMensagem(resultado.mensagem);
        setArquivo(null);
      }
    } catch (erro) {
      setMensagem('Erro de conexão com o servidor.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Importar Dados Institucionais</h2>
        </div>

        <form onSubmit={handleEnviar} className="formulario-form">
          <div>
            <label>Selecione a planilha (Excel ou CSV): </label>
            <input type="file" accept=".csv,.xlsx,.xls" onChange={handleArquivoSelecionado} />
          </div>

          {mensagem && (
            <p style={{ color: mensagem.includes('concluída') ? 'green' : 'red' }}>
              {mensagem}
            </p>
          )}

          <button type="submit" className="br-button btn-custom-cor" disabled={carregando}>
            {carregando ? 'Enviando...' : 'Importar'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default ImportarDados;