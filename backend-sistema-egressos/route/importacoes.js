const express = require('express');
const db = require('../db');
const limiteEnvio = require('../middlewares/limiteEnvio');
const upload = require('../middlewares/upload');
const xlsx = require('xlsx');
const route = express.Router();


route.post('/dadosinstitucional', upload.single('arquivo'), (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const matricula_discente= workbook.SheetNames[0];
    const planilha = workbook.Sheets[matricula_discente];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    const linhasFiltradas = linhas.filter((linha) =>
      linha.status_matricula === 'APROVADO' || linha.status_matricula === 'REPROVADO'
    );

    if (linhasFiltradas.length === 0) {
      return res.status(400).json({ erro: 'Nenhuma linha válida (APROVADO/REPROVADO) encontrada na planilha.' });
    }

    const valores = linhasFiltradas.map((linha) => [
      linha.id_discente_mascarado,
      linha.codigo_componente,
      linha.nome_componente,
      linha.ano_matricula,
      linha.periodo_matricula,
      linha.status_matricula
    ]);

    const sql = 'INSERT INTO dadosinstitucional (id_discente_mascarado, codigo_componente, nome_componente, ano_matricula, periodo_matricula, status_matricula) VALUES ?';

    db.query(sql, [valores], (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao importar histórico institucional' });
      } else {
        console.log('SUCESSO:', resultado);
        res.status(200).json({ mensagem: `Importação concluída: ${resultado.affectedRows} linhas inseridas de ${linhas.length} no total.` });
      }
    });
  } catch (erro) {
    console.log('ERRO ao processar arquivo:', erro);
    res.status(500).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }
});

route.post('/situacaodiscente', upload.single('arquivo'), (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const situacaodiscente= workbook.SheetNames[0];
    const planilha = workbook.Sheets[situacaodiscente];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    const linhasFiltradas = linhas.filter((linha) =>
      linha.status === 'TRANCADO' || linha.status === 'DESTRANCADO'
    );

    if (linhasFiltradas.length === 0) {
      return res.status(400).json({ erro: 'Nenhuma linha válida (TRANCADO/DESTRANCADO) encontrada na planilha.' });
    }

    const valores = linhasFiltradas.map((linha) => [
      linha.ano,
      linha.periodo,
      linha.ano_ingresso,
      linha.periodo_ingresso,
      linha.id_discente_mascarado,
      linha.vinculo,
      linha.status
    ]);

    const sql = 'INSERT INTO situacaodiscente (ano,	periodo,	ano_ingresso,	periodo_ingresso,	id_discente_mascarado,	vinculo,	status) VALUES ?';

    db.query(sql, [valores], (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao importar histórico institucional' });
      } else {
        console.log('SUCESSO:', resultado);
        res.status(200).json({ mensagem: `Importação concluída: ${resultado.affectedRows} linhas inseridas de ${linhas.length} no total.` });
      }
    });
  } catch (erro) {
    console.log('ERRO ao processar arquivo:', erro);
    res.status(500).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }

}
)

route.post('/discente', upload.single('arquivo'), (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const discente= workbook.SheetNames[0];
    const planilha = workbook.Sheets[discente];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    const linhasFiltradas = linhas.filter((linha) =>
      linha.status_atual === 'CONCLUÍDO' || linha.status_atual === 'CANCELADO'
    );

    if (linhasFiltradas.length === 0) {
      return res.status(400).json({ erro: 'Nenhuma linha válida (CONCLUIDO/CANCELADO) encontrada na planilha.' });
    }

    const valores = linhasFiltradas.map((linha) => [
      linha.id_discente_mascarado,
      linha.sexo,
      linha.ano_ingresso,
      linha.periodo_ingresso,
      linha.status_atual,
    ]);

    const sql = 'INSERT INTO discente (	id_discente_mascarado,	sexo,	ano_ingresso,	periodo_ingresso,	status_atual) VALUES ?';

    db.query(sql, [valores], (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao importar histórico discentes' });
      } else {
        console.log('SUCESSO:', resultado);
        res.status(200).json({ mensagem: `Importação concluída: ${resultado.affectedRows} linhas inseridas de ${linhas.length} no total.` });
      }
    });
  } catch (erro) {
    console.log('ERRO ao processar arquivo:', erro);
    res.status(500).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }

}
)

route.post('/discente-sexo', upload.single('arquivo'), (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const planilha = workbook.Sheets[workbook.SheetNames[0]];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    const unicos = new Map();
    linhas.forEach((l) => {
      if (l.id_discente_mascarado) unicos.set(String(l.id_discente_mascarado), l.sexo ?? null);
    });
    const valores = [...unicos.entries()];

    if (valores.length === 0) {
      return res.status(400).json({ erro: 'Nenhuma linha válida encontrada.' });
    }

    const sql = `INSERT INTO discente_sexo (id_discente_mascarado, sexo) VALUES ?
                 ON DUPLICATE KEY UPDATE sexo = VALUES(sexo)`;

    db.query(sql, [valores], (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        return res.status(500).json({ erro: 'Erro ao importar sexo dos discentes' });
      }
      res.status(200).json({ mensagem: `${valores.length} discentes importados.` });
    });
  } catch (erro) {
    console.log('ERRO ao processar arquivo:', erro);
    res.status(500).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }
});


module.exports = route;