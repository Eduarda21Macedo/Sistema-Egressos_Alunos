// Cria o primeiro coordenador (usuario + coordenador). Os seguintes podem ser criados
// por um coordenador logado (POST /coordenador/cadastro).
// Uso: node scripts/criarCoordenador.js "Nome" email@exemplo.com senha matricula 000.000.000-00
require('dotenv').config({ quiet: true });
const bcrypt = require('bcrypt');
const db = require('../db');

async function main() {
  const [nome, email, senha, matricula, cpf] = process.argv.slice(2);

  if (!nome || !email || !senha || !matricula || !cpf) {
    console.log('Uso: node scripts/criarCoordenador.js "Nome" email senha matricula cpf');
    process.exitCode = 1;
    return;
  }
  if (senha.length < 8) {
    console.log('A senha deve ter pelo menos 8 caracteres.');
    process.exitCode = 1;
    return;
  }

  try {
    const senhaHash = await bcrypt.hash(senha, 10);
    const usuarioId = await db.transacao(async (cliente) => {
      const { rows: [usuario] } = await cliente.query(
        'INSERT INTO usuario (nome, email, senha, matricula) VALUES ($1, $2, $3, $4) RETURNING id',
        [nome, email.trim().toLowerCase(), senhaHash, matricula]
      );
      await cliente.query('INSERT INTO coordenador (usuario_id, cpf) VALUES ($1, $2)', [usuario.id, cpf]);
      return usuario.id;
    });
    console.log(`Coordenador criado (usuario_id = ${usuarioId}).`);
  } catch (erro) {
    console.error(erro.code === db.ERRO_DUPLICADO ? 'Email, matrícula ou CPF já cadastrado.' : erro);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
}

main();
