const express = require('express');
const cors = require('cors');

const app = express();

// No Render (e em qualquer hospedagem atrás de proxy) o IP real vem em X-Forwarded-For.
// Sem isso, o limite de tentativas contaria todos os usuários como um só IP.
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Só o front publicado (e o Vite local) pode chamar a API pelo navegador.
// CORS_ORIGIN aceita vários endereços separados por vírgula.
const origensPermitidas = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(cors({ origin: origensPermitidas }));
app.use(express.json({ limit: '1mb' }));

// Para o Render saber que o serviço está de pé (e para "acordar" o plano grátis).
app.get('/saude', (req, res) => res.status(200).json({ ok: true }));

app.use(require('./route/coordenador'));
app.use(require('./route/depoimento'));
app.use(require('./route/importacoes'));
app.use(require('./route/indicadores'));
app.use(require('./route/noticias'));
app.use(require('./route/cadastros'));
app.use(require('./route/login'));
app.use(require('./route/meuCadastro'));
app.use(require('./route/validacao'));

app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

// JSON malformado e outros erros não tratados: resposta genérica.
// eslint-disable-next-line no-unused-vars
app.use((erro, req, res, next) => {
  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido.' });
  }
  if (erro.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Conteúdo grande demais.' });
  }
  console.error('Erro não tratado:', erro);
  res.status(500).json({ erro: 'Erro interno.' });
});

module.exports = app;
