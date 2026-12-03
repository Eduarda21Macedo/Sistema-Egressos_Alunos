import { useState, useEffect } from 'react';
import { API } from '../api';
import './dashboard.css';
import '@govbr-ds/core/dist/core.min.css';


import CardTempoConclusao from './dashboardCards/CardTempoConclusao';
import CardTrancamentos from './dashboardCards/CardTrancamentos';
import CardDisciplinasReprovadas from './dashboardCards/CardDisciplinasReprovadas';
import CardTsg from './dashboardCards/CardTsg';
import CardEvasao from './dashboardCards/CardEvasao';
import CardMural from './dashboardCards/CardMural';
import CarrosselNoticias from './dashboardCards/CarrosselNoticias';

import SeletorAno from './dashboardCards/SeletorAno';
import CardDiscentesAtivos from './dashboardCards/CardDiscentesAtivos';
import CardEgressosPorAno from './dashboardCards/CardEgressosPorAno';
import CardDiscentesCriticos from './dashboardCards/CardDiscentesCriticos';
import CardAlemPrazo from './dashboardCards/CardAlemPrazo';
import CardsEgressos from './dashboardCards/CardsEgressos';

function Dashboard({ depoimentosDash = [] }) {
  // ano que controla os cards pequenos da sidebar
  const [anoSidebar, setAnoSidebar] = useState(null);

  // anos com matrícula (antes o front baixava todas as matrículas só para descobrir isso)
  const [anosInstitucional, setAnosInstitucional] = useState([]);
  useEffect(() => {
    fetch(`${API}/api/anos`)
      .then((r) => (r.ok ? r.json() : []))
      .then((anos) => setAnosInstitucional(Array.isArray(anos) ? anos : []))
      .catch((erro) => console.error('Anos:', erro));
  }, []);

  // começa no ano atual; se ele não existir nos dados, usa o mais recente
  useEffect(() => {
    if (anosInstitucional.length === 0) return;
    setAnoSidebar((atual) => {
      const preferido = atual ?? new Date().getFullYear();
      return anosInstitucional.includes(preferido) ? preferido : anosInstitucional[anosInstitucional.length - 1];
    });
  }, [anosInstitucional]);

  return (
    <div className="container-lg my-4">
      <div className="row mb-4">
        <div className="col-12">
          <h1 className="text-weight-bold text-up-03 border-bottom pb-2">INDICADORES ACADÊMICO</h1>
        </div>
      </div>

      <div className="dashboard-layout">
        <div className="dashboard-main">
          {/* notícias mais recentes em carrossel, no topo de tudo */}
          <CarrosselNoticias />
          <CardTempoConclusao />
          <CardTrancamentos ano={anoSidebar} />
          <CardDisciplinasReprovadas ano={anoSidebar} />
          <CardTsg />
          <CardEvasao />
          <CardMural depoimentos={depoimentosDash} />
        </div>

        {/* SIDEBAR: cards numéricos pequenos, empilhados */}
        <div className="dashboard-sidebar">
          <SeletorAno ano={anoSidebar} anos={anosInstitucional} onChange={setAnoSidebar} />
          <CardDiscentesAtivos ano={anoSidebar} />
          <CardEgressosPorAno ano={anoSidebar} />
          <CardDiscentesCriticos ano={anoSidebar} />
          <CardAlemPrazo ano={anoSidebar} />
          <CardsEgressos />
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
