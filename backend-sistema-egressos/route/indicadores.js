const express = require('express');
const db = require('../db');
const route = express.Router();


// alunos: ingresso + status
route.get('/api/discente', (req, res) => {
  
     db.query(
      `SELECT id_discente_mascarado, ano_ingresso, periodo_ingresso, status_atual
       FROM discente`  ,(erro,resultado) => { // troque pelo nome real da tabela
    if(erro){
    console.error(erro);
    res.status(500).json({ erro: 'Falha ao buscar discentes' });
  }else{
    res.status(200).json(resultado);
  }
});
});

// matrículas: uma linha por disciplina/período
route.get('/api/matriculas', (req, res) => {
  db.query(
    `SELECT DISTINCT id_discente_mascarado, ano_matricula, periodo_matricula
     FROM dadosinstitucional`            // troque pelo nome real da tabela
  , (erro, resultado) => {
    if(erro){
      console.error(erro);
      res.status(500).json({ erro: 'Falha ao buscar matrículas' });
    }else{
      res.status(200).json(resultado);
    }
  });
});
 
route.get('/alunos/alem-do-prazo', (req, res) => {
  const anos = Number(req.query.anos) || 4;
  const ano = Number(req.query.ano) || new Date().getFullYear();

  const hoje = new Date().toISOString().slice(0, 10);
  const fimDoAno = `${ano}-12-31`;
  const dataRef = fimDoAno > hoje ? hoje : fimDoAno;

  const sql = `
    SELECT
      COUNT(*) AS total,
      COALESCE(SUM(dataIngresso <= DATE_SUB(?, INTERVAL ? YEAR)), 0) AS alem_prazo
    FROM alunos
    WHERE dataIngresso IS NOT NULL
      AND dataIngresso <= ?
      AND (dataConclusao IS NULL OR dataConclusao > ?)
  `;

  db.query(sql, [dataRef, anos, dataRef, dataRef], (erro, resultado) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({ erro: 'Erro ao calcular indicador' });
    }
    const total = Number(resultado[0].total);
    const quantidade = Number(resultado[0].alem_prazo);
    res.status(200).json({
      total,
      quantidade,
      percentual: total ? Number(((quantidade / total) * 100).toFixed(1)) : 0,
    });
  });
});


route.get('/api/ativos-por-ano', (req, res) => {
  const ano = Number(req.query.ano);

  const sql = `
    SELECT s.sexo, COUNT(DISTINCT m.id_discente_mascarado) AS quantidade
    FROM dadosinstitucional AS m
    LEFT JOIN discente_sexo AS s
      ON s.id_discente_mascarado = m.id_discente_mascarado
    WHERE m.ano_matricula = ?
    GROUP BY s.sexo
  `;

  db.query(sql, [ano], (erro, resultado) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({
        erro: 'Erro ao buscar ativos por ano',
        detalhe: erro.sqlMessage,
      });
    }
    let masculino = 0, feminino = 0, naoInformado = 0;
    resultado.forEach((r) => {
      const sexo = (r.sexo || '').toString().trim().toUpperCase();
      if (sexo === 'M' || sexo === 'MASCULINO') masculino += r.quantidade;
      else if (sexo === 'F' || sexo === 'FEMININO') feminino += r.quantidade;
      else naoInformado += r.quantidade;
    });
    res.status(200).json({
      total: masculino + feminino + naoInformado,
      masculino,
      feminino,
      naoInformado,
    });
  });
});


// atualizar cadastro de aluno
route.put('/alunos/:id', (req, res) => {
  const { nome, matricula, status, dataIngresso, dataConclusao, periodo_ingresso } = req.body;
  const dataConclusaoFinal = dataConclusao === '' ? null : dataConclusao;

  db.query(
    'UPDATE alunos SET nome=?, matricula=?, status=?, dataIngresso=?, dataConclusao=?, periodo_ingresso=? WHERE id=?',
    [nome, matricula, status, dataIngresso, dataConclusaoFinal, periodo_ingresso, req.params.id],
    (erro, r) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao atualizar aluno' });
      if (r.affectedRows === 0) return res.status(404).json({ erro: 'Aluno não encontrado' });
      res.status(200).json({ mensagem: 'Aluno atualizado!' });
    }
  );
});

module.exports = route;