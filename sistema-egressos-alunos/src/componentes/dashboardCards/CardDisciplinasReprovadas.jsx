import { useState, useEffect } from 'react';
import {
  BarChart, Bar, Cell, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from 'recharts';
import { estiloFiltros, estiloNota } from './estilos';
import { API } from '../../api';

// 1) Componentes com maior TAXA de reprovação no ano (reprovações ÷ matrículas com resultado)
// 2) Desempenho ao longo do tempo do componente escolhido (clique numa barra ou use o seletor)
function CardDisciplinasReprovadas({ ano }) {
  const [top5, setTop5] = useState([]);
  const [codigoSel, setCodigoSel] = useState('');
  const [agrupar, setAgrupar] = useState('ano');
  const [pontos, setPontos] = useState([]);

  useEffect(() => {
    if (!ano) return;
    fetch(`${API}/api/taxa-reprovacao?ano=${ano}&limit=5`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((dados) => {
        const lista = Array.isArray(dados.componentes) ? dados.componentes : [];
        setTop5(lista);
        // mantém a escolha se ainda estiver no top; senão, seleciona o primeiro
        setCodigoSel((atual) => (lista.some((c) => c.codigo === atual) ? atual : lista[0]?.codigo || ''));
      })
      .catch((err) => console.error('Taxa de reprovação:', err));
  }, [ano]);

  useEffect(() => {
    if (!codigoSel) {
      setPontos([]);
      return;
    }
    fetch(
      `${API}/api/taxa-reprovacao-historico?codigo=${encodeURIComponent(codigoSel)}&agrupar=${agrupar}`
    )
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((dados) => setPontos(Array.isArray(dados.pontos) ? dados.pontos : []))
      .catch((err) => console.error('Histórico do componente:', err));
  }, [codigoSel, agrupar]);

  const nomeSel = top5.find((c) => c.codigo === codigoSel)?.nome || '';

  return (
    <div className="br-card">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Disciplinas que Mais Reprovam em {ano}</h2>
      </div>
      <div className="card-content">
        <div className="grafico-container">
          <ResponsiveContainer width="90%" height="90%">
            <BarChart data={top5} margin={{ top: 20, right: 30, left: 10, bottom: 60 }}>
              <XAxis
                dataKey="nome"
                interval={0}
                angle={-45}
                textAnchor="end"
                height={90}
                tick={{ fontSize: 7 }}
                dx={-5}
                dy={5}
              />
              <YAxis domain={[0, 100]} unit="%" />
              <Tooltip
                formatter={(valor, nome, item) => [
                  `${valor}% (${item.payload.reprovacoes} de ${item.payload.matriculas} matrículas)`,
                  'Taxa de reprovação',
                ]}
              />
              <Bar dataKey="taxa" cursor="pointer" onClick={(d) => setCodigoSel(d.codigo)}>
                {top5.map((c) => (
                  <Cell key={c.codigo} fill={c.codigo === codigoSel ? '#1351b4' : '#092288'} fillOpacity={c.codigo === codigoSel ? 1 : 0.65} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p style={estiloNota}>
          Componentes com pelo menos 5 matrículas com resultado no ano. Clique numa barra para ver o histórico.
        </p>
      </div>

      <div className="card-compacto">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Desempenho ao Longo do Tempo</h2>
          <div style={estiloFiltros}>
            <select
              className="br-select"
              value={codigoSel}
              onChange={(e) => setCodigoSel(e.target.value)}
              style={{ padding: '6px', maxWidth: '260px' }}
            >
              {top5.map((c) => (
                <option key={c.codigo} value={c.codigo}>{c.nome}</option>
              ))}
            </select>
            <select
              className="br-select"
              value={agrupar}
              onChange={(e) => setAgrupar(e.target.value)}
              style={{ padding: '6px' }}
            >
              <option value="ano">Por ano</option>
              <option value="semestre">Por semestre</option>
            </select>
          </div>
        </div>
        <div className="card-content">
          <div className="grafico-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={pontos}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="rotulo" />
                <YAxis domain={[0, 100]} unit="%" />
                <Tooltip
                  formatter={(valor, nome, item) => [
                    `${valor}% (${item.payload.reprovacoes} de ${item.payload.matriculas})`,
                    'Taxa de reprovação',
                  ]}
                />
                <Line type="monotone" dataKey="taxa" stroke="#1351b4" strokeWidth={2} dot />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p style={estiloNota}>{nomeSel && `Histórico de ${nomeSel}`}</p>
        </div>
      </div>
    </div>
  );
}

export default CardDisciplinasReprovadas;
