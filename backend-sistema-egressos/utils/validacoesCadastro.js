// Regras compartilhadas entre o cadastro (POST /cadastros) e a atualização
// do próprio cadastro (PUT /meu-cadastro).

const MODALIDADES = ['PRESENCIAL', 'REMOTO', 'HIBRIDO'];
const NIVEIS = ['NAOATUA', 'ESTAGIO', 'JUNIOR', 'PLENO', 'SENIOR', 'GERENCIA'];
const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TAMANHO_MAXIMO_COMPLEMENTAR = 2000;

// Erro de validação: as rotas transformam em 400 com a mensagem para o usuário.
class ErroCadastro extends Error {}

// Dados profissionais do egresso. Devolve o que vai para o banco.
function validarDadosProfissionais({
  statusEmpregabilidade,
  localizacao,
  cargoAlinhadoArea,
  modalidade,
  cargoAtual,
  nivelCargo,
} = {}) {
  if (
    !['NACIONAL', 'INTERNACIONAL'].includes(localizacao) ||
    ![0, 1].includes(statusEmpregabilidade) ||
    !['Sim', 'Não'].includes(cargoAlinhadoArea)
  ) {
    throw new ErroCadastro('Dados do egresso inválidos.');
  }

  const empregado = statusEmpregabilidade === 1;
  if (empregado && (typeof cargoAtual !== 'string' || !cargoAtual.trim() || !MODALIDADES.includes(modalidade) || !NIVEIS.includes(nivelCargo))) {
    throw new ErroCadastro('Informe corretamente os dados profissionais do egresso.');
  }

  return {
    empregado,
    localizacao,
    cargoAlinhado: empregado ? cargoAlinhadoArea === 'Sim' : null,
    modalidade: empregado ? modalidade : null,
    cargoAtual: empregado ? cargoAtual.trim().slice(0, 100) : null,
    nivelCargo: empregado ? nivelCargo : 'NAOATUA',
  };
}

// Pergunta final do formulário (opcional). Texto vazio vira null.
function validarInformacaoComplementar(texto) {
  if (texto === undefined || texto === null) return null;
  if (typeof texto !== 'string') throw new ErroCadastro('Informação complementar inválida.');
  const limpo = texto.trim();
  if (limpo.length > TAMANHO_MAXIMO_COMPLEMENTAR) {
    throw new ErroCadastro(`A informação complementar pode ter no máximo ${TAMANHO_MAXIMO_COMPLEMENTAR} caracteres.`);
  }
  return limpo || null;
}

module.exports = {
  MODALIDADES,
  NIVEIS,
  EMAIL_VALIDO,
  ErroCadastro,
  validarDadosProfissionais,
  validarInformacaoComplementar,
};
