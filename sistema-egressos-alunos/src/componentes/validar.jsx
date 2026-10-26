import React, { useState, useEffect } from 'react';

const API = 'http://localhost:3001';

function formatarData(valor) {
  if (!valor) return '—';
  const d = new Date(valor);
  return isNaN(d) ? String(valor) : d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

const ABAS = {
  alunos: {
    rotulo: 'Alunos',
    vazio: 'Nenhum aluno aguardando validação.',
    colunas: [
      { titulo: 'Nome', valor: (r) => r.nome },
      { titulo: 'Matrícula', valor: (r) => r.matricula },
      { titulo: 'Status', valor: (r) => r.status },
      {
        titulo: 'Ingresso',
        valor: (r) => `${formatarData(r.dataIngresso)}${r.periodo_ingresso ? ` (${r.periodo_ingresso})` : ''}`,
      },
      { titulo: 'Conclusão', valor: (r) => formatarData(r.dataConclusao) },
    ],
  },
  egresso: {
    rotulo: 'Egressos',
    vazio: 'Nenhum egresso aguardando validação.',
    colunas: [
      { titulo: 'Nome', valor: (r) => r.nome },
      { titulo: 'Matrícula', valor: (r) => r.matricula },
      { titulo: 'Conclusão', valor: (r) => formatarData(r.dataConclusao) },
      { titulo: 'Cargo atual', valor: (r) => r.cargo_atual || '—' },
      { titulo: 'Modalidade', valor: (r) => r.modalidade || '—' },
      { titulo: 'Nível', valor: (r) => r.nivel_cargo || '—' },
      { titulo: 'Localização', valor: (r) => r.localizacao || '—' },
    ],
  },
  depoimentos: {
    rotulo: 'Depoimentos',
    vazio: 'Nenhum depoimento aguardando validação.',
    colunas: [
      { titulo: 'Tipo', valor: (r) => r.tipo },
      { titulo: 'Depoimento', valor: (r) => r.texto, largo: true },
    ],
  },
};

function ListaPendentes({ tabela, token, aoAtualizar }) {
  const config = ABAS[tabela];
  const [pendentes, setPendentes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [processando, setProcessando] = useState(null);

  const carregar = async () => {
    setCarregando(true);
    setErro('');
    try {
      const resposta = await fetch(`${API}/${tabela}/pendentes`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro || 'Erro ao buscar pendentes.');
        setPendentes([]);
      } else {
        setPendentes(Array.isArray(dados) ? dados : []);
      }
    } catch (e) {
      setErro('Erro de conexão com o servidor.');
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    carregar();
  }, [tabela]);

  const validar = async (id, validacao) => {
    setProcessando(id);
    setErro('');
    try {
      const resposta = await fetch(`${API}/${tabela}/${id}/validacao`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ validacao }),
      });
      const dados = await resposta.json();
      if (!resposta.ok) {
        setErro(dados.erro || 'Erro ao validar.');
        return;
      }
      setPendentes((atual) => atual.filter((r) => r.id !== id));
      if (aoAtualizar) aoAtualizar(tabela);
    } catch (e) {
      setErro('Erro de conexão com o servidor.');
    } finally {
      setProcessando(null);
    }
  };

  const celula = { padding: 12, verticalAlign: 'top' };

  return (
    <div>
      {erro && (
        <div className="br-message danger" role="alert" style={{ marginBottom: 16 }}>
          <div className="content">{erro}</div>
        </div>
      )}

      {carregando ? (
        <p>Carregando...</p>
      ) : pendentes.length === 0 ? (
        <p>{config.vazio}</p>
      ) : (
        <div style={{ background: '#fff', borderRadius: 8, overflowX: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,.12)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '2px solid #e0e0e0' }}>
                {config.colunas.map((c) => (
                  <th key={c.titulo} style={{ padding: 12 }}>{c.titulo}</th>
                ))}
                <th style={{ padding: 12, textAlign: 'right' }}>Ações</th>
              </tr>
            </thead>
            <tbody>
              {pendentes.map((registro) => (
                <tr key={registro.id} style={{ borderBottom: '1px solid #eee' }}>
                  {config.colunas.map((c) => (
                    <td key={c.titulo} style={{ ...celula, ...(c.largo ? { minWidth: 280, whiteSpace: 'pre-wrap' } : {}) }}>
                      {c.valor(registro)}
                    </td>
                  ))}
                  <td style={{ ...celula, textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <button
                      className="br-button primary small"
                      type="button"
                      disabled={processando === registro.id}
                      onClick={() => validar(registro.id, 'aprovado')}
                      style={{ marginRight: 8 }}
                    >
                      Aprovar
                    </button>
                    <button
                      className="br-button secondary small"
                      type="button"
                      disabled={processando === registro.id}
                      onClick={() => validar(registro.id, 'rejeitado')}
                    >
                      Rejeitar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Validar({ token, aoAtualizar }) {
  const [aba, setAba] = useState('alunos');

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      <h2 style={{ marginTop: 0 }}>Validar cadastros</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {Object.entries(ABAS).map(([chave, a]) => (
          <button
            key={chave}
            type="button"
            className={`br-button ${aba === chave ? 'primary' : 'secondary'}`}
            onClick={() => setAba(chave)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      <ListaPendentes key={aba} tabela={aba} token={token} aoAtualizar={aoAtualizar} />
    </div>
  );
}

export default Validar;
