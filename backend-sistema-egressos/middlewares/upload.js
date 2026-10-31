const multer = require('multer');

// Memória (sem gravar em disco). Limite de 50 MB por arquivo:
// o maior CSV institucional (matrículas) tem ~10 MB.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

module.exports = upload;
