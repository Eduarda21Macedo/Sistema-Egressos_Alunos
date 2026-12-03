import MuralDepoimentos from '../muraldepoimentos';

function CardMural({ depoimentos }) {
  return (
    <div className="br-card" style={{ marginTop: '16px' }}>
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Mural de Depoimentos</h2>
      </div>
      <div className="card-content">
        <MuralDepoimentos depoimentos={depoimentos} />
      </div>
    </div>
  );
}

export default CardMural;
