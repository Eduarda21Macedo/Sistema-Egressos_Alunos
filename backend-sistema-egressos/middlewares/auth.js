const jwt = require('jsonwebtoken');

const SEGREDO_JWT = 'Picanha-saladinha-48589'; // o MESMO valor usado no login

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