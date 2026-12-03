import { useState, useEffect } from 'react';
import { COR } from './cores';
import { API } from '../../api';

const QUANTIDADE = 5;        // quantas notícias recentes entram no carrossel
const INTERVALO_MS = 6000;   // tempo entre trocas automáticas

const ROTULOS = { aviso: 'Aviso', noticia: 'Notícia', evento: 'Evento', oportunidade: 'Oportunidade' };

function formatarDataHora(valor) {
  const d = new Date(valor);
  return isNaN(d) ? '' : d.toLocaleString('pt-BR');
}

const estiloSeta = {
  background: 'transparent',
  border: `1px solid ${COR.primaria}`,
  color: COR.primaria,
  borderRadius: '50%',
  width: 36,
  height: 36,
  cursor: 'pointer',
  fontSize: 18,
  lineHeight: 1,
  flexShrink: 0,
};

// Carrossel das notícias mais recentes (rota pública GET /noticias, da mais nova para a mais antiga).
// Passa sozinho a cada INTERVALO_MS e pausa com o mouse em cima.
// `aoVerTodas` é opcional: se vier, aparece o botão "Ver todas" no cabeçalho.
function CarrosselNoticias({ aoVerTodas }) {
  const [noticias, setNoticias] = useState([]);
  const [atual, setAtual] = useState(0);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    let cancelado = false;
    fetch(`${API}/noticias`)
      .then((r) => (r.ok ? r.json() : []))
      .then((lista) => {
        if (!cancelado && Array.isArray(lista)) setNoticias(lista.slice(0, QUANTIDADE));
      })
      .catch((err) => console.error('Notícias:', err));
    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    if (pausado || noticias.length < 2) return undefined;
    const id = setInterval(() => setAtual((i) => (i + 1) % noticias.length), INTERVALO_MS);
    return () => clearInterval(id);
  }, [pausado, noticias.length]);

  if (noticias.length === 0) return null; // sem notícias, o card nem aparece

  const total = noticias.length;
  const n = noticias[atual];

  return (
    <div
      className="br-card"
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      aria-roledescription="carrossel"
      aria-label="Notícias recentes"
    >
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Últimas Notícias</h2>
        {aoVerTodas && (
          <div className="filtros-card">
            <button type="button" className="br-button secondary small" onClick={aoVerTodas}>
              Ver todas
            </button>
          </div>
        )}
      </div>

      <div className="card-content">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            type="button"
            style={estiloSeta}
            onClick={() => setAtual((i) => (i - 1 + total) % total)}
            aria-label="Notícia anterior"
          >
            ‹
          </button>

          <div style={{ flex: 1, minHeight: 110 }} aria-live="polite">
            <div className="nota-card" style={{ marginTop: 0, marginBottom: 8 }}>
              <strong>{ROTULOS[n.tipo] || n.tipo}</strong>
              {' · '}
              {formatarDataHora(n.criado_em)}
              {n.autor ? ` · ${n.autor}` : ''}
            </div>
            <p
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                display: '-webkit-box',
                WebkitLineClamp: 4,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {n.texto}
            </p>
          </div>

          <button
            type="button"
            style={estiloSeta}
            onClick={() => setAtual((i) => (i + 1) % total)}
            aria-label="Próxima notícia"
          >
            ›
          </button>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
          {noticias.map((item, i) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setAtual(i)}
              aria-label={`Ir para a notícia ${i + 1}`}
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                background: i === atual ? COR.primaria : '#c5c5c5',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default CarrosselNoticias;
