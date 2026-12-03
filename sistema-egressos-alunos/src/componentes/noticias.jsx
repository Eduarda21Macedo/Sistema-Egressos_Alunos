import React, { useState, useEffect } from 'react';
import './formulario.css';
import { API } from '../api';


// Mesma lista do backend (route/noticias.js)
const TIPOS = [
  { valor: 'noticia', rotulo: 'Notícia' },
  { valor: 'evento', rotulo: 'Evento' },
  { valor: 'aviso', rotulo: 'Aviso' },
];
const ROTULOS = Object.fromEntries(TIPOS.map((t) => [t.valor, t.rotulo]));
const LIMITE = 5000;
const ESTADO_INICIAL = { tipo: 'noticia', texto: '' };

function formatarDataHora(valor) {
  const d = new Date(valor);
  return isNaN(d) ? '' : d.toLocaleString('pt-BR');
}

// Lista é pública. O formulário só aparece para o coordenador logado (token).
function Noticias({ token }) {
  const [noticias, setNoticias] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [dados, setDados] = useState(ESTADO_INICIAL);
  const [mensagem, setMensagem] = useState('');
  const [sucesso, setSucesso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  const carregar = async () => {
    try {
      const resposta = await fetch(`${API}/noticias`);
      const lista = await resposta.json();
      setNoticias(Array.isArray(lista) ? lista : []);
    } catch (e) {
      setNoticias([]);
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensagem('');
    setSucesso(false);

    if (!dados.texto.trim()) {
      setMensagem('Escreva o texto da notícia.');
      return;
    }

    setEnviando(true);
    try {
      const resposta = await fetch(`${API}/noticias`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ tipo: dados.tipo, texto: dados.texto.trim() }),
      });
      const resultado = await resposta.json().catch(() => ({}));

      if (!resposta.ok) {
        setMensagem(resultado.erro || `Erro ao cadastrar (código ${resposta.status}).`);
        return;
      }

      setSucesso(true);
      setMensagem(resultado.mensagem || 'Notícia cadastrada!');
      setDados(ESTADO_INICIAL);
      carregar();
    } catch (erro) {
      setMensagem('Erro de conexão com o servidor.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {token && (
        <div className="formulario-container" style={{ paddingTop: 0 }}>
          <div className="br-card formulario-card">
            <div className="card-header">
              <h2 className="text-weight-bold text-up-01 m-0">Cadastrar notícia</h2>
            </div>

            <form onSubmit={handleSubmit} className="formulario-form">
              <div>
                <label>Tipo:</label>
                <select
                  value={dados.tipo}
                  onChange={(e) => setDados({ ...dados, tipo: e.target.value })}
                  className="meu-input-customizado"
                >
                  {TIPOS.map((t) => (
                    <option key={t.valor} value={t.valor}>{t.rotulo}</option>
                  ))}
                </select>
              </div>

              <div>
                <label>Texto:</label>
                <textarea
                  value={dados.texto}
                  onChange={(e) => setDados({ ...dados, texto: e.target.value })}
                  maxLength={LIMITE}
                  rows={6}
                  required
                  className="meu-input-customizado"
                />
                <small style={{ color: '#666' }}>{dados.texto.length}/{LIMITE}</small>
              </div>

              {mensagem && (
                <p style={{ margin: 0, color: sucesso ? 'green' : 'red' }}>{mensagem}</p>
              )}

              <button className="br-button btn-custom-cor" type="submit" disabled={enviando}>
                {enviando ? 'Publicando...' : 'Publicar'}
              </button>
            </form>
          </div>
        </div>
      )}

      <h1 className="text-weight-bold text-up-03 border-bottom pb-2" style={{ marginBottom: 16 }}>
        Notícias
      </h1>

      {carregando && <p>Carregando...</p>}
      {!carregando && noticias.length === 0 && <p>Nenhuma notícia publicada ainda.</p>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {noticias.map((n, i) => {
          const data = formatarDataHora(n.criado_em ?? n.data_criacao ?? n.data ?? n.created_at);
          return (
            <article key={n.id ?? i} className="br-card">
              <div className="card-header">
                <h2 className="text-weight-bold text-up-01 m-0">{ROTULOS[n.tipo] || 'Notícia'}</h2>
                {data && <small style={{ color: '#666' }}>{data}</small>}
              </div>
              <div className="card-content">
                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{n.texto}</p>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export default Noticias;
