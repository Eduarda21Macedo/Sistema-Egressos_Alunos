import React from 'react';
import './menu.css';
function Menu({ mudarPagina,paginaAtual,coordenadorLogado,cadastroDepoimento }) {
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
          Cadastro do Aluno
          </button>
          <button
            className={`br-button btn-custom-cor  ${paginaAtual === 'cadastro' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`}
            type="button"
            onClick={() => mudarPagina('cadastroegresso')}
          >
          Cadastro do Egresso
          </button>
          <button className={`br-button btn-custom-cor ${paginaAtual === 'depoimentos' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('depoimentos')}>
          Depoimento 
          </button>

          {coordenadorLogado ? (
          <button className={`br-button btn-custom-cor ${paginaAtual === 'importar' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('importar')}>
          Importar Dados
          </button>

           ) : (
          <button className={`br-button btn-custom-cor ${paginaAtual === 'login' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('login')}>
          Login 
          </button>
           )}

         
        </nav>

  );}
export default Menu;