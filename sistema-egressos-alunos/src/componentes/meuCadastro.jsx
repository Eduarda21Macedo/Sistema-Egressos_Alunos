import React, { useState, useEffect } from 'react';
import './formulario.css';
import { API } from '../api';

// Aluno/egresso logado vê e atualiza o próprio cadastro.
// Dados acadêmicos vêm da coordenação: aparecem só para leitura.

function formatarData(valor) {
  if (!valor) return '—';
  const d = new Date(valor);
  return isNaN(d) ? String(valor) : d.toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

function formatarDataHora(valor) {
  if (!valor) return null;
  const d = new Date(valor);
  return isNaN(d) ? null : d.toLocaleString('pt-BR');
}

// Converte a resposta do servidor para o estado do formulário (tudo string).
function paraFormulario(c) {
  return {
    nome: c.nome || '',
    email: c.email || '',
    sexo: c.sexo || '',
    informacaoComplementar: c.informacaoComplementar || '',
    egresso: c.egresso
      ? {
          statusEmpregabilidade: String(c.egresso.statusEmpregabilidade),
          localizacao: c.egresso.localizacao || 'NACIONAL',
          cargoAlinhadoArea: c.egresso.cargoAlinhadoArea || 'Sim',
          modalidade: c.egresso.modalidade || 'PRESENCIAL',
          cargoAtual: c.egresso.cargoAtual || '',
          nivelCargo: c.egresso.nivelCargo || 'NAOATUA',
        }
      : null,
  };
}

const VALIDACAO = {
  VALIDADO: 'Validado pela coordenação',
  DEPENDENTE: 'Aguardando validação da coordenação',
  INVALIDO: 'Recusado pela coordenação',
};

function MeuCadastro({ token, aoAtualizarNome }) {
  const [cadastro, setCadastro] = useState(null);
  const [form, setForm] = useState(null);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    fetch(`${API}/meu-cadastro`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        const dados = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(dados.erro || 'Erro ao carregar cadastro.');
        return dados;
      })
      .then((dados) => {
        setCadastro(dados);
        setForm(paraFormulario(dados));
      })
      .catch((e) => setErro(e.message));
  }, [token]);

  const atualizar = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }));
  const atualizarEgresso = (campo, valor) =>
    setForm((f) => ({ ...f, egresso: { ...f.egresso, [campo]: valor } }));

  const salvar = async (e) => {
    e.preventDefault();
    setErro('');
    setMensagem('');
    setSalvando(true);

    const empregado = form.egresso?.statusEmpregabilidade === '1';
    const corpo = {
      nome: form.nome.trim(),
      email: form.email.trim(),
      sexo: form.sexo || null,
      informacaoComplementar: form.informacaoComplementar.trim() || null,
      egresso: form.egresso
        ? {
            statusEmpregabilidade: Number(form.egresso.statusEmpregabilidade),
            localizacao: form.egresso.localizacao,
            cargoAlinhadoArea: empregado ? form.egresso.cargoAlinhadoArea : 'Não',
            modalidade: empregado ? form.egresso.modalidade : null,
            cargoAtual: empregado ? form.egresso.cargoAtual.trim() : null,
            nivelCargo: empregado ? form.egresso.nivelCargo : 'NAOATUA',
          }
        : undefined,
    };

    try {
      const r = await fetch(`${API}/meu-cadastro`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(corpo),
      });
      const dados = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(dados.erro || 'Erro ao salvar.');

      setCadastro(dados.cadastro);
      setForm(paraFormulario(dados.cadastro));
      setMensagem(dados.mensagem);
      aoAtualizarNome?.(dados.cadastro.nome);
    } catch (e2) {
      setErro(e2.message);
    } finally {
      setSalvando(false);
    }
  };

  if (!form) {
    return (
      <div className="formulario-container">
        <p>{erro || 'Carregando seu cadastro...'}</p>
      </div>
    );
  }

  const ehEgresso = !!form.egresso;
  const empregado = form.egresso?.statusEmpregabilidade === '1';
  const ultimaAtualizacao = formatarDataHora(cadastro.atualizadoEm);

  return (
    <div className="formulario-container">
      <div className="br-card formulario-card">
        <div className="card-header">
          <h2 className="text-weight-bold text-up-01 m-0">Meu Cadastro</h2>
          <p style={{ margin: '4px 0 0', color: '#666', fontSize: 14 }}>
            {VALIDACAO[cadastro.validacao] || cadastro.validacao}
            {ultimaAtualizacao ? ` · última atualização em ${ultimaAtualizacao}` : ''}
          </p>
        </div>

        <form onSubmit={salvar} className="formulario-form">
          <h3>Dados pessoais</h3>

          <div>
            <label htmlFor="mc-nome" className="campo-label">Nome completo:</label>
            <input id="mc-nome" type="text" required maxLength={255} value={form.nome}
              onChange={(e) => atualizar('nome', e.target.value)} className="meu-input-customizado" />
          </div>

          <div>
            <label htmlFor="mc-email" className="campo-label">Email:</label>
            <input id="mc-email" type="email" required value={form.email}
              onChange={(e) => atualizar('email', e.target.value)} className="meu-input-customizado" />
          </div>

          <div>
            <label htmlFor="mc-sexo" className="campo-label">Sexo:</label>
            <select id="mc-sexo" value={form.sexo} onChange={(e) => atualizar('sexo', e.target.value)}
              className="meu-input-customizado">
              <option value="">Não informado</option>
              <option value="Feminino">Feminino</option>
              <option value="Masculino">Masculino</option>
              <option value="Outro">Outro</option>
            </select>
          </div>

          <h3>Dados acadêmicos</h3>
          <div className="formulario-historico-box" style={{ fontSize: 14, lineHeight: 1.7 }}>
            <div><strong>Matrícula:</strong> {cadastro.matricula}</div>
            <div><strong>Ingresso:</strong> {formatarData(cadastro.dataIngresso)} ({cadastro.periodoIngresso})</div>
            <div><strong>Status:</strong> {cadastro.status}</div>
            {ehEgresso && <div><strong>Conclusão:</strong> {formatarData(cadastro.egresso.dataConclusao)}</div>}
            <small style={{ color: '#666' }}>
              Para corrigir dados acadêmicos, procure a coordenação do curso.
            </small>
          </div>

          {ehEgresso && (
            <>
              <h3>Situação profissional</h3>

              <div>
                <label htmlFor="mc-empregado" className="campo-label">Está empregado atualmente?</label>
                <select id="mc-empregado" value={form.egresso.statusEmpregabilidade}
                  onChange={(e) => atualizarEgresso('statusEmpregabilidade', e.target.value)}
                  className="meu-input-customizado">
                  <option value="1">Sim</option>
                  <option value="0">Não</option>
                </select>
              </div>

              <div>
                <label htmlFor="mc-localizacao" className="campo-label">
                  {empregado ? 'Localização do emprego:' : 'Onde você está?'}
                </label>
                <select id="mc-localizacao" value={form.egresso.localizacao}
                  onChange={(e) => atualizarEgresso('localizacao', e.target.value)}
                  className="meu-input-customizado">
                  <option value="NACIONAL">Nacional</option>
                  <option value="INTERNACIONAL">Internacional</option>
                </select>
              </div>

              {empregado && (
                <>
                  <div>
                    <label htmlFor="mc-cargo" className="campo-label">Cargo atual:</label>
                    <input id="mc-cargo" type="text" required maxLength={100} value={form.egresso.cargoAtual}
                      onChange={(e) => atualizarEgresso('cargoAtual', e.target.value)}
                      className="meu-input-customizado" />
                  </div>

                  <div>
                    <label htmlFor="mc-nivel" className="campo-label">Nível do cargo:</label>
                    <select id="mc-nivel" value={form.egresso.nivelCargo}
                      onChange={(e) => atualizarEgresso('nivelCargo', e.target.value)}
                      className="meu-input-customizado">
                      <option value="NAOATUA">Não atua na área de TI</option>
                      <option value="ESTAGIO">Estágio</option>
                      <option value="JUNIOR">Júnior</option>
                      <option value="PLENO">Pleno</option>
                      <option value="SENIOR">Sênior</option>
                      <option value="GERENCIA">Gerência</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="mc-modalidade" className="campo-label">Modalidade de trabalho:</label>
                    <select id="mc-modalidade" value={form.egresso.modalidade}
                      onChange={(e) => atualizarEgresso('modalidade', e.target.value)}
                      className="meu-input-customizado">
                      <option value="PRESENCIAL">Presencial</option>
                      <option value="REMOTO">Remoto</option>
                      <option value="HIBRIDO">Híbrido</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="mc-alinhado" className="campo-label">Cargo alinhado à área de formação?</label>
                    <select id="mc-alinhado" value={form.egresso.cargoAlinhadoArea}
                      onChange={(e) => atualizarEgresso('cargoAlinhadoArea', e.target.value)}
                      className="meu-input-customizado">
                      <option value="Sim">Sim</option>
                      <option value="Não">Não</option>
                    </select>
                  </div>
                </>
              )}
            </>
          )}

          <div>
            <label htmlFor="mc-complementar" className="campo-label">
              Há alguma informação complementar que não foi contemplada neste formulário? (opcional)
            </label>
            <textarea id="mc-complementar" rows={4} maxLength={2000} value={form.informacaoComplementar}
              onChange={(e) => atualizar('informacaoComplementar', e.target.value)}
              className="meu-input-customizado" style={{ resize: 'vertical', minHeight: 96 }} />
            <small style={{ color: '#666' }}>{form.informacaoComplementar.length}/2000</small>
          </div>

          {erro && <p role="alert" style={{ color: '#b00020', margin: 0 }}>{erro}</p>}
          {mensagem && <p role="status" style={{ color: '#1e5649', margin: 0 }}>{mensagem}</p>}

          <button type="submit" className="br-button btn-custom-cor" disabled={salvando}>
            {salvando ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default MeuCadastro;
