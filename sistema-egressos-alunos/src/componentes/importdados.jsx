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

  const numero = (n) => Number(n ?? 0).toLocaleString('pt-BR');

  return (
    <div className="formulario-container">
      {/* card mais largo que o padrão: a tabela de histórico tem 7 colunas */}
      <div className="br-card formulario-card importar-card">
        <div className="importar-cabecalho">
          <h2 className="text-weight-bold text-up-01 m-0">Importar Dados Institucionais</h2>
          <p className="importar-subtitulo">
            Envie os CSVs de discentes, situação por período e matrículas — juntos e em qualquer ordem.
          </p>
        </div>

        <form onSubmit={handleEnviar} className="importar-form">
          <label className="importar-envio">
            <span className="importar-envio-titulo">Selecione os arquivos CSV</span>
            <input type="file" accept=".csv" multiple onChange={handleArquivosSelecionados} className="importar-arquivo" />
          </label>

          {arquivos.length > 0 && (
            <ul className="importar-lista importar-selecionados">
              {arquivos.map((a) => (
                <li key={a.name}>{a.name} ({(a.size / 1024 / 1024).toFixed(1)} MB)</li>
              ))}
            </ul>
          )}

          <label className="importar-opcao">
            <input type="checkbox" checked={substituir} onChange={(e) => setSubstituir(e.target.checked)} />
            <span>
              Substituir dados anteriores de situação/matrículas
              <small>use quando o arquivo for a exportação completa</small>
            </span>
          </label>

          {erro && <p className="importar-erro">{erro}</p>}

          {relatorio.length > 0 && (
            <div className="importar-lista importar-relatorio">
              <strong>Importação concluída.</strong>
              <ul>
                {relatorio.map((r) => (
                  <li key={r.arquivo}>
                    {NOME_TIPO[r.tipo] || r.tipo} ({r.arquivo}): {numero(r.linhas_gravadas)} gravadas de {numero(r.linhas_lidas)} lidas
                    {r.linhas_ignoradas > 0 && `, ${numero(r.linhas_ignoradas)} ignoradas`}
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
          <section className="importar-historico">
            <h3 className="text-weight-bold text-up-01 m-0">Últimas importações</h3>
            {/* em tela estreita a tabela rola dentro do card, sem passar da borda */}
            <div className="importar-tabela-rolagem">
              <table className="importar-tabela">
                <thead>
                  <tr>
                    <th>Data</th>
                    <th>Arquivo</th>
                    <th>Tipo</th>
                    <th className="importar-num">Lidas</th>
                    <th className="importar-num">Gravadas</th>
                    <th className="importar-num">Ignoradas</th>
                    <th>Por</th>
                  </tr>
                </thead>
                <tbody>
                  {historico.map((h) => (
                    <tr key={h.id}>
                      <td className="importar-data">{new Date(h.criado_em).toLocaleString('pt-BR')}</td>
                      <td className="importar-nome-arquivo">{h.arquivo}</td>
                      <td>{NOME_TIPO[h.tipo] || h.tipo}</td>
                      <td className="importar-num">{numero(h.linhas_lidas)}</td>
                      <td className="importar-num">{numero(h.linhas_inseridas)}</td>
                      <td className="importar-num">{numero(h.linhas_ignoradas)}</td>
                      <td>{h.criado_por || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default ImportarDados;
