import React from 'react';
import './menu.css';
function Menu({ mudarPagina, paginaAtual, coordenadorLogado, usuarioLogado, nomeUsuario, aoSair }) {
  return(
    <nav style={{  width: '100%', height: '70px', backgroundColor: '#1E5649', display: 'flex',  flexDirection: 'row', gap: '16px', padding: '0 16px', alignItems: 'center', boxSizing: 'border-box' }}>
          <button
            className={`br-button btn-custom-cor   ${paginaAtual === 'dashboard' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`}
            type="button"
            onClick={() => mudarPagina('dashboard')}
          >
          Dashboard
          </button>

          { /* usuariologado */}

          {usuarioLogado ? (
          <>  
          <button className={`br-button btn-custom-cor ${paginaAtual === 'depoimentos' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`}
           type="button" onClick={() => mudarPagina('depoimentos')}>
          Depoimentos
          </button>
          <button className={`br-button btn-custom-cor ${paginaAtual === 'noticias' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('noticias')}>
          Notícias
          </button>
          </>
          ) : ( 
          <button
            className={`br-button btn-custom-cor   ${paginaAtual === 'loginUsuario' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`}
            type="button"
            onClick={() => mudarPagina('loginUsuario')}
          >
          Login Usuário
          </button> )
          }

          {coordenadorLogado ? (
          <>
          {/* aluno/egresso envia depoimento; todo mundo lê as notícias */}
          <button className={`br-button btn-custom-cor ${paginaAtual === 'depoimentos' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('depoimentos')}>
          Depoimentos
          </button>
          <button className={`br-button btn-custom-cor ${paginaAtual === 'noticias' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('noticias')}>
          Notícias
          </button>
          <button className={`br-button btn-custom-cor ${paginaAtual === 'validar' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('validar')}>
          Validar Cadastros
          </button>
          <button className={`br-button btn-custom-cor ${paginaAtual === 'importar' ? 'br-button btn-custom-cor' : 'br-button btn-custom'}`} type="button" onClick={() => mudarPagina('importar')}>
          Importar Dados
          </button>
          </>

           ) : (""
           )}

          {usuarioLogado && (
          <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12, color: '#fff' }}>
            {nomeUsuario}
            <button className="br-button btn-custom" type="button" onClick={aoSair}>
              Sair
            </button>
          </span>
          )}

        </nav>

  );}
export default Menu;
