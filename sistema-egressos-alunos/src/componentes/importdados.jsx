import React, { useState, useEffect } from 'react';
import './formulario.css';
import { API as API_BASE } from '../api';

const API = `${API_BASE}/importacoes/institucional`;

const NOME_TIPO = {
  discente: 'Discentes',
  situacao: 'Situação por período',
  matricula: 'Matrículas em componentes',
};

function ImportarDados({ token }) {
  const [arquivos, setArquivos] = useState([]);
  const [substituir, setSubstituir] = useState(false);
  const [erro, setErro] = useState('');
  const [relatorio, setRelatorio] = useState([]);
  const [historico, setHistorico] = useState([]);
  const [carregando, setCarregando] = useState(false);

  const carregarHistorico = async () => {
    try {
      const resposta = await fetch(API, { headers: { Authorization: `Bearer ${token}` } });
      if (resposta.ok) setHistorico(await resposta.json());
    } catch (e) {
      /* o histórico é opcional */
    }
  };

  useEffect(() => {
    carregarHistorico();
  }, []);

  const handleArquivosSelecionados = (e) => {
    setArquivos(Array.from(e.target.files));
    setErro('');
    setRelatorio([]);
  };

  const handleEnviar = async (e) => {
    e.preventDefault();

    if (arquivos.length === 0) {
      setErro('Selecione pelo menos um arquivo CSV.');
      return;
    }
    if (arquivos.length > 3) {
      setErro('Envie no máximo 3 arquivos (discente, situação e matrículas).');
      return;
    }

    if (
      substituir &&
      !window.confirm('Isso apaga as situações/matrículas já importadas antes de gravar os novos arquivos. Continuar?')
    ) {
      return;
    }

    setCarregando(true);
    setErro('');
    setRelatorio([]);

    const formData = new FormData();
    arquivos.forEach((a) => formData.append('arquivos', a));
    formData.append('substituir', substituir ? 'true' : 'false');

    try {
      const resposta = await fetch(API, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      const resultado = await resposta.json();

      if (!resposta.ok) {
        setErro([resultado.erro, resultado.detalhe].filter(Boolean).join(' — ') || 'Erro ao importar arquivos.');
      } else {
        setRelatorio(resultado.arquivos || []);
        setArquivos([]);
        e.target.reset();
        carregarHistorico();
      }
    } catch (err) {
      setErro('Erro de conexão com o servidor.');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="formulario-container">
      {/* card mais largo que o padrão: a tabela de histórico tem 7 colunas */}
      <div className="br-card formulario-card importar-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Importar Dados Institucionais</h2>
        </div>

        <form onSubmit={handleEnviar} className="formulario-form">
          <div>
            <label>Selecione os CSVs (discente, situação por período e matrículas — pode enviar juntos, em qualquer ordem): </label>
            <input type="file" accept=".csv" multiple onChange={handleArquivosSelecionados} className="importar-arquivo" />
          </div>

          {arquivos.length > 0 && (
            <ul className="importar-lista">
              {arquivos.map((a) => (
                <li key={a.name}>{a.name} ({(a.size / 1024 / 1024).toFixed(1)} MB)</li>
              ))}
            </ul>
          )}

          <label>
            <input type="checkbox" checked={substituir} onChange={(e) => setSubstituir(e.target.checked)} />{' '}
            Substituir dados anteriores de situação/matrículas (use quando o arquivo for a exportação completa)
          </label>

          {erro && <p style={{ color: 'red' }}>{erro}</p>}

          {relatorio.length > 0 && (
            <div className="importar-lista" style={{ color: 'green' }}>
              <strong>Importação concluída.</strong>
              <ul>
                {relatorio.map((r) => (
                  <li key={r.arquivo}>
                    {NOME_TIPO[r.tipo] || r.tipo} ({r.arquivo}): {r.linhas_gravadas} gravadas de {r.linhas_lidas} lidas
                    {r.linhas_ignoradas > 0 && `, ${r.linhas_ignoradas} ignoradas`}
                    {r.avisos.map((av) => (
                      <div key={av} style={{ color: '#a60' }}>⚠ {av}</div>
                    ))}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button type="submit" className="br-button btn-custom-cor" disabled={carregando}>
            {carregando ? 'Importando (pode levar alguns segundos)...' : 'Importar'}
          </button>
        </form>

        {historico.length > 0 && (
          <div style={{ marginTop: 24 }}>
            <h3 className="text-weight-bold">Últimas importações</h3>
            {/* em tela estreita a tabela rola dentro do card, sem passar da borda */}
            <div className="importar-tabela-rolagem">
            <table className="importar-tabela">
              <thead>
                <tr><th align="left">Data</th><th align="left">Arquivo</th><th align="left">Tipo</th><th>Lidas</th><th>Gravadas</th><th>Ignoradas</th><th align="left">Por</th></tr>
              </thead>
              <tbody>
                {historico.map((h) => (
                  <tr key={h.id}>
                    <td className="importar-data">{new Date(h.criado_em).toLocaleString('pt-BR')}</td>
                    <td className="importar-nome-arquivo">{h.arquivo}</td>
                    <td>{NOME_TIPO[h.tipo] || h.tipo}</td>
                    <td align="center">{h.linhas_lidas}</td>
                    <td align="center">{h.linhas_inseridas}</td>
                    <td align="center">{h.linhas_ignoradas}</td>
                    <td>{h.criado_por || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ImportarDados;
