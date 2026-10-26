const express = require('express');
const cors = require('cors');
const app = express();


app.use(cors());
app.use(express.json());

app.use('/alunos', require('./route/alunos'));
app.use('/historico', require('./route/historico'));
app.use('/egresso', require('./route/egresso'));
app.use('/depoimentos', require('./route/depoimentos'));
app.use('/dadosinstitucional', require('./route/dadosinstitucional'));
app.use('/situacaodiscente', require('./route/situacaodiscente'));