import React from 'react';
import './menu.css';
function Menu({ mudarPagina,paginaAtual }) {
  return(
    <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px' }}>
          <button
            className={`br-button ${paginaAtual === 'dashboard' ? 'primary' : 'secondary'}`}
            type="button"
            onClick={() => mudarPagina('dashboard')}
          >
            Dashboard
          </button>
          <button
            className={`br-button ${paginaAtual === 'cadastro' ? 'primary' : 'secondary'}`}
            type="button"
            onClick={() => mudarPagina('cadastro')}
          >
            Cadastro
          </button>
        </nav>

);
}
export default Menu;