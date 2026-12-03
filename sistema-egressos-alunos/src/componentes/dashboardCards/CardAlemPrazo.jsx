import { useState, useEffect } from 'react';
import CardNumero from './CardNumero';
import { API } from '../../api';

const PRAZO_MAXIMO = 12; // PPC: 12 semestres, descontados os trancados (art. 125 §5º)

// Discentes ativos no ano que ultrapassaram o prazo máximo do PPC
function CardAlemPrazo({ ano }) {
  const [alemPrazo, setAlemPrazo] = useState({ total: 0, quantidade: 0, percentual: 0 });

  useEffect(() => {
    if (!ano) return;

    async function buscarAlemPrazo() {
      try {
        const resposta = await fetch(`${API}/api/alem-do-prazo?ano=${ano}&prazo=${PRAZO_MAXIMO}`);
        if (!resposta.ok) throw new Error('Rota indisponível');
        const dados = await resposta.json();
        setAlemPrazo({
          total: dados.total.ativos,
          quantidade: dados.total.alemPrazo,
          percentual: dados.total.percentualAlemPrazo,
        });
      } catch (err) {
        console.error('Erro ao buscar além do prazo:', err);
      }
    }

    buscarAlemPrazo();
  }, [ano]);

  return (
    <CardNumero titulo="Discentes Além do Prazo" valor={alemPrazo.quantidade}>
      em {ano}, acima de {PRAZO_MAXIMO} semestres, descontados os trancados ({Number(alemPrazo.percentual).toFixed(1)}% de {alemPrazo.total})
    </CardNumero>
  );
}

export default CardAlemPrazo;
