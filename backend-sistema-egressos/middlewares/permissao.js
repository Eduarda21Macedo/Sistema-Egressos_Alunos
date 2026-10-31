const db = require('../db');

// Relê o perfil do banco a cada requisição (e não do token), assim, quando o
// coordenador valida ou invalida alguém, vale na hora, sem precisar relogar.
async function carregarPerfil(usuarioId) {
  const [linhas] = await db.promise().execute(
    `SELECT u.id,
            a.id AS aluno_id,
            a.validacao,
            EXISTS (SELECT 1 FROM coordenador c WHERE c.usuario_id = u.id) AS eh_coordenador,
            EXISTS (SELECT 1 FROM egresso e WHERE e.aluno_id = a.id)       AS eh_egresso
       FROM usuario u
       LEFT JOIN aluno a ON a.usuario_id = u.id
      WHERE u.id = ?`,
    [usuarioId]
  );

  if (!linhas[0]) return null;

  return {
    usuarioId: linhas[0].id,
    alunoId: linhas[0].aluno_id,
    validacao: linhas[0].validacao,
    ehCoordenador: !!linhas[0].eh_coordenador,
    ehEgresso: !!linhas[0].eh_egresso,
  };
}

// `verificar(perfil)` devolve null se pode, ou a mensagem de erro (403) se não pode.
// Usar depois de auth.usuario.
function comPerfil(verificar) {
  return async (req, res, next) => {
    try {
      const perfil = await carregarPerfil(req.usuario.id);
      if (!perfil) {
        return res.status(401).json({ erro: 'Sessão inválida. Faça login novamente.' });
      }

      const motivo = verificar(perfil);
      if (motivo) return res.status(403).json({ erro: motivo });

      req.perfil = perfil;
      next();
    } catch (erro) {
      console.error('Erro ao verificar permissão:', erro);
      res.status(500).json({ erro: 'Erro ao verificar permissão.' });
    }
  };
}

const MSG_NAO_VALIDADO = 'Seu cadastro ainda não foi validado pela coordenação.';

module.exports = {
  // Depoimento: precisa ser aluno/egresso já VALIDADO (coordenador não tem aluno_id).
  alunoValidado: comPerfil((p) => {
    if (!p.alunoId) return 'Apenas alunos e egressos podem enviar depoimentos.';
    if (p.validacao !== 'VALIDADO') return MSG_NAO_VALIDADO;
    return null;
  }),

  // Notícia: coordenador ou aluno/egresso já VALIDADO.
  podePostar: comPerfil((p) => {
    if (p.ehCoordenador || p.validacao === 'VALIDADO') return null;
    return MSG_NAO_VALIDADO;
  }),
};
