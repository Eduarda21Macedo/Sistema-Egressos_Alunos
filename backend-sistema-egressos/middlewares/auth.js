const jwt = require('jsonwebtoken');

const SEGREDO_JWT = process.env.JWT_SECRET || 'Picanha-saladinha-48589';

// Lê e valida o token. Em caso de erro já responde 401 e devolve null.
function lerToken(req, res) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.status(401).json({ erro: 'Token não fornecido.' });
    return null;
  }

  try {
    return jwt.verify(authHeader.split(' ')[1], SEGREDO_JWT);
  } catch (erro) {
    res.status(401).json({ erro: 'Token inválido ou expirado.' });
    return null;
  }
}

// Qualquer usuário logado (aluno, egresso ou coordenador).
// Deixa { id, papel } em req.usuario (id = usuario.id).
function verificarUsuario(req, res, next) {
  const dados = lerToken(req, res);
  if (!dados) return;
  req.usuario = dados;
  next();
}

// Só coordenador. É o `auth` que as rotas já existentes usam (validar, importar...).
function verificarToken(req, res, next) {
  const dados = lerToken(req, res);
  if (!dados) return;

  if (dados.papel !== 'coordenador') {
    return res.status(403).json({ erro: 'Acesso restrito a coordenadores.' });
  }

  req.usuario = dados;
  req.coordenador = dados;
  next();
}

module.exports = verificarToken;
module.exports.usuario = verificarUsuario;
module.exports.SEGREDO_JWT = SEGREDO_JWT;
