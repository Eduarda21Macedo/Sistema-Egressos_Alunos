import React from 'react';
import './menu.css';
function Menu({ mudarPagina,paginaAtual }) {
  return(
    <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px', padding: '16px' }}>
          <button
            className={`br-button btn-custom-cor   ${paginaAtual === 'dashboard' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`}
            type="button"
            onClick={() => mudarPagina('dashboard')}
          >
            Dashboard
          </button>
          <button
            className={`br-button btn-custom-cor  ${paginaAtual === 'cadastro' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`}
            type="button"
            onClick={() => mudarPagina('cadastro')}
          >
            Cadastro
          </button>
        </nav>

);
}
export default Menu;