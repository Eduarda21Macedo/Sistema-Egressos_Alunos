import React, { useState } from 'react';

function Depoimentos({ cadastroDepoimento }) {
  const [depoimento, setDepoimento] = useState({
   tipo : 'aluno',
   texto : '',

  });


    const handleSubmit = (e) => {
      e.preventDefault();
      if (!depoimento.tipo || !depoimento.texto){
        alert('Existe campos vazios!');
        return;
      }
  
      cadastroDepoimento(depoimento);
      setDepoimento({ tipo: 'aluno', texto: '' });
    };
  


return(
 <div className="formulario-container">      {/* ← Div 1, a nova, envolvendo tudo */}
  <div className="br-card formulario-card">  {/* card do design system */}
    <div className="card-header">
      <h2 className="text-weight-bold text-up-01 m-0">Depoimentos</h2>
    </div>



<form onSubmit={handleSubmit} className="formulario-form">
  <div>
    <label>Tipo:</label>

    <select
      value={depoimento.tipo}
      onChange={(e) => setDepoimento({ ...depoimento, tipo: e.target.value })}
      className = "meu-input-customizado"
    >
      <option value="aluno">Aluno</option>
      <option value="egresso">Egresso</option>
    </select>
  </div>
  <div>



  </div>
  <div>
    <label>Texto:</label>
    <textarea 
      value={depoimento.texto}
      onChange={(e) => setDepoimento({ ...depoimento, texto: e.target.value })}
      className = "meu-input-customizado"
    />
  </div>
  <button className={`br-button btn-custom-cor`} type="submit">
    Cadastrar
  </button>
</form>
</div>
</div>
)
}



export default Depoimentos;