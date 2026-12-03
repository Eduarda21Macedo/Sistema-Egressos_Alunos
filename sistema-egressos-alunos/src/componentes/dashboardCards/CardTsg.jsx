import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid, ResponsiveContainer } from 'recharts';
import { COR } from './cores';
import { API } from '../../api';

// TSG - Taxa de Sucesso na Graduação, por coorte de ingresso
function CardTsg() {
  const [agrupar, setAgrupar] = useState('ano');
  const [prazo, setPrazo] = useState(10);
  const [coortes, setCoortes] = useState([]);
  const [coorteSel, setCoorteSel] = useState('');
  const [mostrarIncompletas, setMostrarIncompletas] = useState(false);

  useEffect(() => {
    fetch(`${API}/api/tsg?agrupar=${agrupar}&prazo=${prazo}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((dados) => {
        const lista = Array.isArray(dados.coortes) ? dados.coortes : [];
        setCoortes(lista);
        // mantém a coorte escolhida; se não existir mais (troca de ano/semestre), usa a última coorte completa
        setCoorteSel((atual) => {
          if (lista.some((c) => c.rotulo === atual)) return atual;
          const ultimaCompleta = [...lista].reverse().find((c) => c.prazoCompleto);
          const escolhida = ultimaCompleta || lista[lista.length - 1];
          return escolhida ? escolhida.rotulo : '';
        });
      })
      .catch((err) => console.error('TSG:', err));
  }, [agrupar, prazo]);

  const dadosGrafico = mostrarIncompletas ? coortes : coortes.filter((c) => c.prazoCompleto);
  const coorte = coortes.find((c) => c.rotulo === coorteSel) || null;

  return (
    <div className="br-card">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Taxa de Sucesso na Graduação (TSG) por Coorte</h2>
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
            {[8, 10, 12, 15].map((n) => (
              <option key={n} value={n}>Prazo: {n} semestres</option>
            ))}
          </select>
          <div className="br-checkbox">
            <input
              id="incompletas-tsg"
              type="checkbox"
              checked={mostrarIncompletas}
              onChange={(e) => setMostrarIncompletas(e.target.checked)}
            />
            <label htmlFor="incompletas-tsg">Mostrar coortes incompletas</label>
          </div>
        </div>
      </div>
      <div className="card-content">
        <div className="grafico-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dadosGrafico}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="rotulo" />
              <YAxis domain={[0, 100]} unit="%" />
              <Tooltip formatter={(valor) => (valor === null || valor === undefined ? '—' : `${valor}%`)} />
              <Legend />
              <Bar dataKey="tsgFinal" name="Concluíram (qualquer época)" fill={COR.verde} />
              <Bar dataKey="tsgPrazo" name={`Concluíram em até ${prazo} semestres`} fill={COR.primaria} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="nota-card">
          Coorte completa = todos os ingressantes já tiveram {prazo} semestres para concluir.
          Em coortes incompletas, a TSG no prazo não é calculada e a final tende a subir.
        </p>
      </div>

      <div className="card-compacto">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">TSG da Coorte</h2>
        </div>
        <div className="card-content card-numero">
          {coorte ? (
            <>
              <span className="valor">{coorte.tsgFinal.toFixed(1)}%</span>
              <span className="legenda">
                {coorte.concluidos} de {coorte.ingressantes} ingressantes de {coorte.rotulo} concluíram
              </span>
              <span className="legenda">
                {coorte.prazoCompleto
                  ? `Em até ${prazo} semestres: ${coorte.tsgPrazo.toFixed(1)}% (${coorte.concluidosNoPrazo})`
                  : `Coorte ainda não completou ${prazo} semestres: taxa em andamento`}
              </span>
              <span className="legenda">
                Ativos: {coorte.ativos} · Trancados: {coorte.trancados} · Evadidos: {coorte.evadidos}
                {coorte.desconhecidos > 0 && ` · Desconhecidos: ${coorte.desconhecidos}`}
              </span>
              {coorte.concluidosSemData > 0 && (
                <span className="legenda">
                  {coorte.concluidosSemData} concluído(s) sem data de conclusão na situação por período (ficam fora do cálculo no prazo)
                </span>
              )}
            </>
          ) : (
            <span className="legenda">Sem dados de coorte.</span>
          )}
          <select
            className="select-gov"
            value={coorteSel}
            onChange={(e) => setCoorteSel(e.target.value)}
          >
            {coortes.map((c) => (
              <option key={c.rotulo} value={c.rotulo}>{c.rotulo}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}

export default CardTsg;
