import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts';
import { COR } from './cores';
import { API } from '../../api';

// Tempo médio de conclusão, por coorte de ingresso
function CardTempoConclusao() {
  const [agrupar, setAgrupar] = useState('ano');
  const [prazo, setPrazo] = useState(12);
  const [coortes, setCoortes] = useState([]);
  const [geral, setGeral] = useState(null);
  const [mostrarIncompletas, setMostrarIncompletas] = useState(false);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    setErro(null);
    fetch(`${API}/api/tempo-conclusao?agrupar=${agrupar}&prazo=${prazo}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((dados) => {
        setCoortes(Array.isArray(dados.coortes) ? dados.coortes : []);
        setGeral(dados.geral || null);
      })
      .catch((err) => {
        console.error('Tempo de conclusão:', err);
        setErro('Não foi possível carregar o tempo de conclusão.');
      });
  }, [agrupar, prazo]);

  // só coortes com ao menos um concluído com data; incompletas ficam ocultas por padrão
  const dadosGrafico = coortes.filter(
    (c) => c.mediaSemestres !== null && (mostrarIncompletas || c.prazoCompleto)
  );

  return (
    <div className="br-card">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Tempo de Conclusão por Coorte</h2>
        <div className="filtros-card">
          <select
            className="select-gov"
            value={agrupar}
            onChange={(e) => setAgrupar(e.target.value)}
          >
            <option value="ano">Coorte por ano</option>
            <option value="semestre">Coorte por semestre</option>
          </select>
          <select
            className="select-gov"
            value={prazo}
            onChange={(e) => setPrazo(Number(e.target.value))}
          >
            {[10, 12, 14, 16].map((n) => (
              <option key={n} value={n}>Coorte completa após {n} semestres</option>
            ))}
          </select>
          <div className="br-checkbox">
            <input
              id="incompletas-tempo"
              type="checkbox"
              checked={mostrarIncompletas}
              onChange={(e) => setMostrarIncompletas(e.target.checked)}
            />
            <label htmlFor="incompletas-tempo">Mostrar coortes incompletas</label>
          </div>
        </div>
      </div>
      <div className="card-content">
        {erro && <div className="br-message danger" role="alert">
            <div className="icon"><i className="fas fa-times-circle" aria-hidden="true"></i></div>
            <div className="content"><span className="message-title">{erro}</span></div>
          </div>}
        <div className="grafico-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dadosGrafico}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="rotulo" />
              <YAxis unit=" sem." />
              <Tooltip formatter={(valor) => (valor === null || valor === undefined ? '—' : `${valor} semestres`)} />
              <Legend />
              <Bar dataKey="mediaSemestres" name="Média" fill={COR.primaria} />
              <Bar dataKey="medianaSemestres" name="Mediana" fill={COR.verde} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="nota-card">
          Semestres contados a partir do de ingresso (ingresso e conclusão no mesmo semestre = 1), considerando só
          quem concluiu. Em coortes incompletas, só aparecem os que concluíram mais rápido, então a média fica
          artificialmente baixa — por isso elas ficam ocultas por padrão.
        </p>
      </div>

      <div className="card-compacto">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Tempo Médio de Conclusão</h2>
        </div>
        <div className="card-content card-numero">
          {geral && geral.mediaSemestres !== null ? (
            <>
              <span className="valor">{geral.mediaSemestres}</span>
              <span className="legenda">
                semestres (≈ {geral.mediaAnos} anos), média de {geral.concluidosComData} concluintes de coortes completas
              </span>
              <span className="legenda">Mediana: {geral.medianaSemestres} semestres</span>
            </>
          ) : (
            <span className="legenda">Sem coortes completas com data de conclusão.</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default CardTempoConclusao;
