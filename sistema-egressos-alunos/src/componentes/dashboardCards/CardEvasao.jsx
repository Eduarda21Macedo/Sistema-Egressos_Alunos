import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { COR } from './cores';
import { API } from '../../api';

// Evasão: em que semestre o aluno sai
function CardEvasao() {
  const [ingresso, setIngresso] = useState('todas');
  const [visao, setVisao] = useState('curso');
  const [evasao, setEvasao] = useState(null);
  const [erro, setErro] = useState(null);

  useEffect(() => {
    setErro(null);
    fetch(`${API}/api/evasao?ingresso=${ingresso}`)
      .then((r) => {
        if (!r.ok) throw new Error('Erro ' + r.status);
        return r.json();
      })
      .then(setEvasao)
      .catch((err) => {
        console.error('Evasão:', err);
        setErro('Não foi possível carregar os dados de evasão.');
      });
  }, [ingresso]);

  const dadosGrafico = evasao
    ? (visao === 'curso' ? evasao.distribuicaoCurso : evasao.distribuicaoCalendario)
    : [];

  return (
    <div className="br-card">
      <div className="card-header">
        <h2 className="text-weight-bold text-up-01 m-0">Em que Semestre o Aluno Evade</h2>
        <div className="filtros-card">
          <select
            className="select-gov"
            value={visao}
            onChange={(e) => setVisao(e.target.value)}
          >
            <option value="curso">Semestre do curso (1º, 2º, ...)</option>
            <option value="calendario">Semestre do calendário (2019.1, ...)</option>
          </select>
          <select
            className="select-gov"
            value={ingresso}
            onChange={(e) => setIngresso(e.target.value)}
          >
            <option value="todas">Todas as coortes</option>
            {(evasao?.anosIngresso || []).map((ano) => (
              <option key={ano} value={ano}>Ingressantes de {ano}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="card-content">
        {erro && <div className="br-message danger" role="alert">
            <div className="icon"><i className="fas fa-times-circle" aria-hidden="true"></i></div>
            <div className="content"><span className="message-title">{erro}</span></div>
          </div>}
        <div className="grafico-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dadosGrafico}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="rotulo" />
              <YAxis />
              <Tooltip
                formatter={(valor, nome, item) =>
                  nome === 'Evadidos' ? [`${valor} (${item.payload.percentual}%)`, nome] : [valor, nome]
                }
              />
              <Bar dataKey="quantidade" name="Evadidos" fill={COR.perigo} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        {evasao && (
          <p className="nota-card">
            {evasao.evadidos} evadidos de {evasao.ingressantes} ingressantes ({evasao.taxaEvasao}%) —
            considerando cancelados, desligados e excluídos.
            {' '}Semestre da evasão = semestre seguinte ao último com disciplina aprovada ou reprovada.
            {evasao.semData > 0 && ` ${evasao.semData} sem nenhuma matrícula com resultado (fora do gráfico).`}
            {evasao.inconsistentes > 0 && ` ${evasao.inconsistentes} com evasão anterior ao ingresso (fora do gráfico).`}
          </p>
        )}
      </div>
      <div className="card-compacto">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Semestre Mais Crítico para Evasão</h2>
        </div>
        <div className="card-content card-numero">
          {evasao && evasao.pico ? (
            <>
              <span className="valor">{evasao.pico.rotulo}</span>
              <span className="legenda">
                semestre com mais saídas ({evasao.pico.percentual}% dos {evasao.comData} evadidos)
              </span>
              <span className="legenda">Mediana: {evasao.medianaSemestre}º semestre</span>
            </>
          ) : (
            <span className="legenda">Sem dados de evasão.</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default CardEvasao;
