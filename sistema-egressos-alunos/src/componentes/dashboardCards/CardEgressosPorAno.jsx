import { useState, useEffect } from 'react';
import { estiloNota } from './estilos';
import { API } from '../../api';

// Egressos (concluintes) do ano selecionado, por sexo
function CardEgressosPorAno({ ano }) {
  const [egressosPorAno, setEgressosPorAno] = useState([]);

  useEffect(() => {
    fetch(`${API}/egresso-institucional/por-ano`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((lista) => {
        // o MySQL devolve SUM como texto, então converto para número
        setEgressosPorAno(
          lista.map((i) => ({
            ano: Number(i.ano),
            quantidade: Number(i.quantidade),
            feminino: Number(i.feminino),
            masculino: Number(i.masculino),
          }))
        );
      })
      .catch((err) => console.error('Egressos por ano:', err));
  }, []);

  const doAno = egressosPorAno.find((e) => e.ano === ano) || { quantidade: 0, feminino: 0, masculino: 0 };
  const semSexo = doAno.quantidade - doAno.feminino - doAno.masculino;

  return (
    <div className="br-card card-compacto">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Egressos por Ano</h2>
      </div>
      <div className="card-content">
        <div className="criticos-comparativo">
          <div>
            <span className="valor">{doAno.feminino}</span>
            <span className="legenda">Feminino</span>
          </div>
          <div>
            <span className="valor">{doAno.masculino}</span>
            <span className="legenda">Masculino</span>
          </div>
        </div>
        <p style={estiloNota}>
          Total em {ano}: {doAno.quantidade}
          {semSexo > 0 && ` (${semSexo} sem sexo informado)`}
        </p>
      </div>
    </div>
  );
}

export default CardEgressosPorAno;
