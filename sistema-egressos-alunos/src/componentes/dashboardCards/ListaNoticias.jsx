import { useState, useEffect } from 'react';
import { API } from '../../api';

const ROTULOS = {
  aviso: 'Aviso',
  noticia: 'Notícia',
  evento: 'Evento',
  oportunidade: 'Oportunidade',
};

function formatarDataHora(data) {
  if (!data) return '';
  const dataConvertida = new Date(data);
  if (isNaN(dataConvertida.getTime())) return '';
  return dataConvertida.toLocaleString('pt-BR');
}

function ListaNoticias() {
  const [carregando, setCarregando] = useState(false);
  const [noticias, setNoticias] = useState([]);

  useEffect(() => {
    async function buscarNoticias() {
      setCarregando(true);
      try {
        const resposta = await fetch(`${API}/noticias`);
        if (!resposta.ok) {
          throw new Error(`Erro ao buscar notícias: ${resposta.status}`);
        }
        const dados = await resposta.json();
        setNoticias(Array.isArray(dados) ? dados : []);
      } catch (erro) {
        console.error('Erro ao carregar notícias:', erro);
        setNoticias([]);
      } finally {
        setCarregando(false);
      }
    }

    buscarNoticias();
  }, []);

  return (
    <>
      <h2 style={{ marginTop: 0 }}>Notícias</h2>

      {carregando ? (
        <p>Carregando...</p>
      ) : noticias.length === 0 ? (
        <p>Ainda não há notícias.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {noticias.map((n) => (
            <div key={n.id} className="br-card">
              <div className="card-content">
                <div style={{ fontSize: 13, color: '#666', marginBottom: 8 }}>
                  <strong>{ROTULOS[n.tipo] || n.tipo}</strong>
                  {' · '}{formatarDataHora(n.criado_em)}
                  {n.autor ? ` · ${n.autor}` : ''}
                </div>
                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{n.texto}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export default ListaNoticias;
