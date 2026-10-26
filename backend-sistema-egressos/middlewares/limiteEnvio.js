
const rateLimit = require('express-rate-limit');

const limiteEnvio = rateLimit({
  windowMs: 15 * 60 * 1000, // janela de 15 minutos
  max: 10,                  // até 10 envios por IP nessa janela
  message: { erro: 'Muitas tentativas. Tente novamente mais tarde.' },
});

module.exports = limiteEnvio;      