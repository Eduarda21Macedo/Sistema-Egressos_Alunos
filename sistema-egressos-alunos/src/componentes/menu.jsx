import React from 'react';
import './menu.css';
function Menu({ mudarPagina }) {
  return(<div style={{ display: 'flex',flexDirection: 'column',   justifyContent: 'center', alignItems: 'center',  minHeight: '100vh',gap: '24px'
    }}>
    <h1 style={{ fontSize: '36px', fontWeight: 'bold', margin: 0 }}>
        Sistema de Acompanhamento de Alunos e Egressos
      </h1>

   

    <button className= "br-button meu-botao-cadastro" type="button" onClick={() => mudarPagina('cadastro')}>Cadastro</button>
    <button className= "br-button meu-botao-cadastro" type="button"   onClick={() => mudarPagina('dashboard')}>Dashboard</button>
  </div>
 
);
}
export default Menu;