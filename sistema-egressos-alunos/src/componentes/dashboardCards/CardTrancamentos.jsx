import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { COR } from './cores';
import { API } from '../../api';

// Taxa de trancamento por semestre: trancados ÷ discentes em permanência (ATIVO + TRANCADO)
function CardTrancamentos({ ano }) {
  const [dados, setDados] = useState([]);

  useEffect(() => {
    const filtro = ano ? `?ano=${ano}` : '';
    fetch(`${API}/api/taxa-trancamento${filtro}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((resp) => setDados(Array.isArray(resp.semestres) ? resp.semestres : []))
      .catch((err) => console.error('Taxa de trancamento:', err));
  }, [ano]);

  return (
    <div className="br-card">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Taxa de Trancamento Semestral</h2>
      </div>
      <div className="card-content">
        <div className="grafico-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dados}>
              <XAxis dataKey="rotulo" />
              <YAxis unit="%" />
              <Tooltip
                formatter={(valor, nome, item) => [
                  `${valor}% (${item.payload.trancados} de ${item.payload.permanencia} discentes)`,
                  'Taxa de trancamento',
                ]}
              />
              <Bar dataKey="taxa" fill={COR.perigo} name="Taxa de trancamento" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

export default CardTrancamentos;
