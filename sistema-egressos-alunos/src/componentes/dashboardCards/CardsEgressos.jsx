import { useState, useEffect } from 'react';
import CardNumero from './CardNumero';
import { API } from '../../api';

// Cards com os dados que os próprios egressos informam no cadastro.
// Só contam egressos já validados pela coordenação (o servidor já filtra).
function CardsEgressos() {
  const [dados, setDados] = useState(null);

  useEffect(() => {
    fetch(`${API}/api/egressos-indicadores`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then(setDados)
      .catch((err) => console.error('Indicadores de egressos:', err));
  }, []);

  const semCadastro = dados && dados.total === 0;

  return (
    <>
      {/* O cadastro ainda não pergunta a data do primeiro emprego, então não há como calcular. */}
      <CardNumero titulo="Tempo Médio para Inserção no Mercado" valor="—">
        ainda sem dados: o cadastro não registra a data do primeiro emprego
      </CardNumero>

      <CardNumero titulo="Taxa de Evasão por Empregabilidade" valor={dados ? dados.desempregados : '—'}>
        {semCadastro
          ? 'nenhum egresso validado ainda'
          : `egressos sem emprego (${dados ? dados.percentualDesempregados : 0}% de ${dados ? dados.total : 0})`}
      </CardNumero>

      <CardNumero titulo="Alinhamento do Cargo com a Formação" valor={dados ? dados.alinhados : '—'}>
        {semCadastro
          ? 'nenhum egresso validado ainda'
          : `egressos em cargo alinhado (${dados ? dados.percentualAlinhados : 0}% dos empregados)`}
      </CardNumero>
    </>
  );
}

export default CardsEgressos;
