const jwt = require('jsonwebtoken');

const SEGREDO_JWT = process.env.JWT_SECRET || 'Picanha-saladinha-48589';

function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ erro: 'Token não fornecido.' });
  }

  const token = authHeader.split(' ')[1];

  jwt.verify(token, SEGREDO_JWT, (erro, dadosDecodificados) => {
    if (erro) {
      return res.status(401).json({ erro: 'Token inválido ou expirado.' });
    }
    req.coordenador = dadosDecodificados;
    next();
  });
}

module.exports = verificarToken;

module.exports.SEGREDO_JWT = SEGREDO_JWT;