import React from 'react';

function Menu({ mudarPagina }) {
  return(<div>
    <button onClick={() => mudarPagina('cadastro')}>Cadastro</button>
    <button onClick={() => mudarPagina('dashboard')}>Dashboard</button>
  </div>
  
);
}
export default Menu;