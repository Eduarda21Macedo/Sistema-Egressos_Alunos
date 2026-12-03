import { useState, useEffect } from 'react';
import { estiloNota } from './estilos';
import { API } from '../../api';

// Discentes ativos no ano selecionado, por sexo
function CardDiscentesAtivos({ ano }) {
  const [ativos, setAtivos] = useState({ total: 0, masculino: 0, feminino: 0, naoInformado: 0 });

  useEffect(() => {
    if (!ano) return;

    async function buscarAtivos() {
      try {
        const resposta = await fetch(`${API}/api/ativos-por-ano?ano=${ano}`);
        if (!resposta.ok) throw new Error(`Erro ${resposta.status}`);
        setAtivos(await resposta.json());
      } catch (err) {
        console.error('Ativos por ano:', err);
      }
    }

    buscarAtivos();
  }, [ano]);

  return (
    <div className="br-card card-compacto">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Discentes Ativos</h2>
      </div>
      <div className="card-content">
        <div className="criticos-comparativo">
          <div>
            <span className="valor">{ativos.feminino}</span>
            <span className="legenda">Feminino</span>
          </div>
          <div>
            <span className="valor">{ativos.masculino}</span>
            <span className="legenda">Masculino</span>
          </div>
        </div>
        <p style={estiloNota}>
          Total em {ano}: {ativos.total}
          {ativos.naoInformado > 0 && ` (${ativos.naoInformado} sem sexo informado)`}
        </p>
      </div>
    </div>
  );
}

export default CardDiscentesAtivos;
