const jwt = require('jsonwebtoken');

// Sem valor padrão: um segredo escrito no código permitiria a qualquer um forjar
// um token de coordenador. Gere um com:
//   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
const SEGREDO_JWT = process.env.JWT_SECRET;
if (!SEGREDO_JWT || SEGREDO_JWT.length < 32) {
  throw new Error('Defina JWT_SECRET com pelo menos 32 caracteres (veja .env.example).');
}

// Lê e valida o token. Em caso de erro já responde 401 e devolve null.
function lerToken(req, res) {
  const [tipo, token] = (req.headers.authorization || '').split(' ');

  if (tipo !== 'Bearer' || !token) {
    res.status(401).json({ erro: 'Token não fornecido.' });
    return null;
  }

  try {
    return jwt.verify(token, SEGREDO_JWT, { algorithms: ['HS256'] });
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

// Só coordenador.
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
