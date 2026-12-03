// Card pequeno da sidebar com um número em destaque e uma legenda.
function CardNumero({ titulo, valor, children }) {
  return (
    <div className="br-card card-compacto">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">{titulo}</h2>
      </div>
      <div className="card-content card-numero">
        <span className="valor">{valor}</span>
        <span className="legenda">{children}</span>
      </div>
    </div>
  );
}

export default CardNumero;
