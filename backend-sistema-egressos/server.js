const xlsx = require('xlsx');
// bcrypt = require('bcrypt');
const bcrypt = require('bcryptjs'); 
const jwt = require('jsonwebtoken');

const app = require('./app');

app.listen(3001, () => {
  console.log('Servidor rodando: 3001');
});


