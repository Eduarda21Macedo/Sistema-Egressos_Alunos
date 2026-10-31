// Cria um coordenador no schema novo (usuario + coordenador).
// Uso: node scripts/criarCoordenador.js "Nome" email@exemplo.com senha matricula 000.000.000-00
const bcrypt = require('bcrypt');
const db = require('../db');

async function main() {
  const [nome, email, senha, matricula, cpf] = process.argv.slice(2);

  if (!nome || !email || !senha || !matricula || !cpf) {
    console.log('Uso: node scripts/criarCoordenador.js "Nome" email senha matricula cpf');
    process.exitCode = 1;
    return;
  }

  const conexao = await db.promise().getConnection();
  try {
    await conexao.beginTransaction();
    const senhaHash = await bcrypt.hash(senha, 10);

    const [usuario] = await conexao.execute(
      'INSERT INTO usuario (nome, email, senha, matricula) VALUES (?, ?, ?, ?)',
      [nome, email, senhaHash, matricula]
    );
    await conexao.execute(
      'INSERT INTO coordenador (usuario_id, cpf) VALUES (?, ?)',
      [usuario.insertId, cpf]
    );

    await conexao.commit();
    console.log(`Coordenador criado (usuario_id = ${usuario.insertId}).`);
  } catch (erro) {
    await conexao.rollback();
    console.error(
      erro.code === 'ER_DUP_ENTRY'
        ? 'Email, matrícula ou CPF já cadastrado.'
        : erro
    );
    process.exitCode = 1;
  } finally {
    conexao.release();
    db.end();
  }
}

main();
