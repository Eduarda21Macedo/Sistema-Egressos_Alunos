const rateLimit = require('express-rate-limit');

// Instância própria para o login não gastar o limite de cadastros (limiteEnvio).
const limiteLogin = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { erro: 'Muitas tentativas de login. Tente novamente mais tarde.' },
});

module.exports = limiteLogin;
