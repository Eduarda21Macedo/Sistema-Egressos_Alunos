import { useState, useEffect } from 'react';
import Menu from './componentes/menuVisitante';
import Dashboard from './componentes/dashboard';
import ImportarDados from './componentes/importdados';
import Depoimentos from './componentes/depoimentos';
import Validar from './componentes/validar';
import LoginUsuario from './componentes/loginUsuario';
import FormularioAlunoEgresso from './componentes/formularioAlunoEgresso';
import Noticias from './componentes/noticias';
import MeuCadastro from './componentes/meuCadastro';
import { API } from './api';

// A sessão fica no sessionStorage: sobrevive a um F5, some ao fechar a aba.
const CHAVE_SESSAO = 'sessao-egressos';

function lerSessaoSalva() {
  try {
    const sessao = JSON.parse(sessionStorage.getItem(CHAVE_SESSAO));
    if (!sessao?.token) return null;
    // descarta token já vencido (o campo exp do JWT está em segundos)
    const { exp } = JSON.parse(atob(sessao.token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return exp * 1000 > Date.now() ? sessao : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [paginaAtual, setPaginaAtual] = useState('dashboard');
  const [depoimentos, setDepoimentos] = useState([]);

  // Sessão de qualquer usuário logado: { token, nome, papel: 'aluno' | 'coordenador', validacao }
  const [sessao, setSessao] = useState(lerSessaoSalva);
  const coordenadorLogado = sessao?.papel === 'coordenador';

  useEffect(() => {
    if (sessao) sessionStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
    else sessionStorage.removeItem(CHAVE_SESSAO);
  }, [sessao]);

  const carregarDepoimentos = async () => {
    try {
      const resposta = await fetch(`${API}/depoimentos`);
      const lista = await resposta.json();
      setDepoimentos(Array.isArray(lista) ? lista : []);
    } catch (erro) {
      console.error('Erro ao carregar depoimentos:', erro);
    }
  };
  useEffect(() => {
    carregarDepoimentos();
  }, []);

  const aoCadastrar = async (novoCadastro) => {
    const resposta = await fetch(`${API}/cadastros`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(novoCadastro),
    });
    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
      throw new Error(dados.erro || 'Erro ao cadastrar.');
    }
    return dados;
  };

  const mudarPagina = (pagina) => {
    setPaginaAtual(pagina);
  };

  // login único: aluno, egresso ou coordenador
  const aoLogarUsuario = (dados) => {
    setSessao(dados);
    setPaginaAtual('dashboard');
  };

  const aoSair = () => {
    setSessao(null);
    setPaginaAtual('dashboard');
  };

  // O servidor descobre o aluno pelo token e só aceita quem já foi validado.
  const cadastroDepoimento = async (texto) => {
    const resposta = await fetch(`${API}/depoimento`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${sessao?.token}`,
      },
      body: JSON.stringify({ texto }),
    });
    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
      throw new Error(dados.erro || 'Erro ao enviar depoimento.');
    }

    carregarDepoimentos(); // já publicado: atualiza o mural
    return dados;
  };

  const token = sessao?.token;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', backgroundColor: '#f3f5f7', fontFamily: 'Arial, sans-serif' }}>
      <Menu mudarPagina={mudarPagina} paginaAtual={paginaAtual} coordenadorLogado={coordenadorLogado} usuarioLogado={!!sessao} nomeUsuario={sessao?.nome} aoSair={aoSair} />

      <div style={{ flex: 1, padding: '28px 32px', overflowY: 'auto' }}>
        {paginaAtual === 'dashboard' && <Dashboard depoimentosDash={depoimentos} />}
        {paginaAtual === 'cadastro' && <FormularioAlunoEgresso aoCadastrar={aoCadastrar} />}
        {paginaAtual === 'importar' && coordenadorLogado && <ImportarDados token={token} />}
        {paginaAtual === 'validar' && coordenadorLogado && <Validar token={token} />}
        {paginaAtual === 'depoimentos' && <Depoimentos cadastroDepoimento={cadastroDepoimento} logado={!!sessao} irParaLogin={() => mudarPagina('loginUsuario')} />}
        {paginaAtual === 'noticias' && <Noticias token={token} />}
        {paginaAtual === 'meuCadastro' && sessao && !coordenadorLogado && (
          <MeuCadastro token={token} aoAtualizarNome={(nome) => setSessao((s) => ({ ...s, nome }))} />
        )}
        {paginaAtual === 'loginUsuario' && <LoginUsuario mudarPagina={mudarPagina} aoLogarUsuario={aoLogarUsuario} />}
      </div>

      <footer style={{ backgroundColor: '#1e5649', color: '#fff', textAlign: 'center', padding: '16px 32px', fontSize: 14, lineHeight: 1.5 }}>
        <div>© {new Date().getFullYear()} UFMA – Universidade Federal do Maranhão</div>
        <div>Sistema desenvolvido como trabalho acadêmico.</div>
      </footer>
    </div>
  );
}
