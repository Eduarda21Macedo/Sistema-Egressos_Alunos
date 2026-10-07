import { useState } from 'react';
import './muraldepoimentos.css';

const ROTULOS = { egresso: 'Egresso', aluno: 'Aluno' };
const POR_PAGINA = 6;

export default function MuralDepoimentos({ depoimentos = [] }) {
  const [filtro, setFiltro] = useState('todos');
  const [limite, setLimite] = useState(POR_PAGINA);

  const ordenados = [...depoimentos].sort((a, b) => b.id - a.id);
  const filtrados = filtro === 'todos'
    ? ordenados
    : ordenados.filter((d) => d.tipo === filtro);
  const visiveis = filtrados.slice(0, limite);

  return (
    <div>
      <select
        className="br-select"
        value={filtro}
        onChange={(e) => { setFiltro(e.target.value); setLimite(POR_PAGINA); }}
        style={{ padding: '6px', maxWidth: '200px' }}
      >
        <option value="todos">Todos</option>
        <option value="egresso">Egressos</option>
        <option value="aluno">Alunos</option>
      </select>

      {filtrados.length === 0 ? (
        <p style={{ marginTop: '16px' }}>Ainda não há depoimentos.</p>
      ) : (
        <div className="mural">
          {visiveis.map((d) => (
            <div key={d.id} className={`br-card mural-item mural-${d.tipo}`}>
              <div className="card-content">
                <p className="mural-texto">“{d.texto}”</p>
                <span className="mural-autor">— {ROTULOS[d.tipo] || d.tipo}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {filtrados.length > limite && (
        <button
          className="br-button secondary"
          style={{ marginTop: '16px' }}
          onClick={() => setLimite(limite + POR_PAGINA)}
        >
          Ver mais depoimentos ({filtrados.length - limite} restantes)
        </button>
      )}
    </div>
  );
}