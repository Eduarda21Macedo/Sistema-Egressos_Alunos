// Seletor de ano que controla os cards pequenos da sidebar.
function SeletorAno({ ano, anos, onChange }) {
  return (
    <div className="seletor-ano-global">
      <label htmlFor="ano-global">Selecionar ano:</label>
      <select
        id="ano-global"
        className="select-gov"
        value={ano ?? ''}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        {anos.map((a) => (
          <option key={a} value={a}>{a}</option>
        ))}
      </select>
    </div>
  );
}

export default SeletorAno;
