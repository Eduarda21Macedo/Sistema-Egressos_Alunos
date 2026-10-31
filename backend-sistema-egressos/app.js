const express = require('express');
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.json());

app.use(require('./route/alunos'));
app.use(require('./route/coordenador'));
app.use(require('./route/depoimento'));
app.use(require('./route/egresso'));
app.use(require('./route/historico'));
app.use(require('./route/importacoes'));
app.use(require('./route/indicadores'));
app.use(require('./route/noticias'));
app.use(require('./route/cadastros'));
app.use(require('./route/login'));
app.use(require('./route/validacao'));

module.exports = app;