import { useState, useEffect } from 'react';
import { API } from '../../api';

// Situação de risco (art. 127) no ano selecionado: discentes que cursaram
// alguma disciplina no ano, considerando as reprovações até o fim dele.
//  crítico = 3 reprovações no mesmo componente, ou reprovação em tudo em algum semestre
//  alerta  = 2 reprovações no mesmo componente
function CardDiscentesCriticos({ ano }) {
  const [risco, setRisco] = useState(null);

  useEffect(() => {
    if (!ano) return;
    let cancelado = false; // evita mostrar a resposta de um ano já trocado
    setRisco(null);

    fetch(`${API}/api/discentes-risco?ano=${encodeURIComponent(ano)}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then((dados) => {
        if (!cancelado) setRisco(dados);
      })
      .catch((err) => console.error('Discentes em risco:', err));

    return () => {
      cancelado = true;
    };
  }, [ano]);

  return (
    <div className="br-card card-compacto">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">
          Discentes em Situação de Risco{ano ? ` (${ano})` : ''}
        </h2>
      </div>
      <div className="card-content">
        <div className="criticos-comparativo">
          <div>
            <span className="valor">{risco ? risco.totalCriticos : '—'}</span>
            <span className="legenda">Críticos (art. 127)</span>
          </div>
          <div>
            <span className="valor">{risco ? risco.totalAlertas : '—'}</span>
            <span className="legenda">Em alerta (2 reprovações)</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CardDiscentesCriticos;
