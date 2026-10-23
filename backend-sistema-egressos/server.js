const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const multer = require('multer');
const xlsx = require('xlsx');
const upload = multer({ storage: multer.memoryStorage() });
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const app = express();

app.use(cors());
app.use(express.json());

app.listen(3001, () => {
  console.log('Servidor rodando: 3001');
});

const db = mysql.createConnection({
  host: 'localhost',
  port: '3306',
  user: 'root',
  password: '123456',
  database: 'sistema_egresso_aluno',
});

db.connect((erro) => {
  if (erro) {
    console.log('Erro ao conectar:', erro);
  } else {
    console.log('Conectado ao DB!');
  }
});

const rateLimit = require('express-rate-limit');

const limiteEnvio = rateLimit({
  windowMs: 15 * 60 * 1000, // janela de 15 minutos
  max: 10,                  // até 10 envios por IP nessa janela
  message: { erro: 'Muitas tentativas. Tente novamente mais tarde.' },
});

app.post('/alunos', limiteEnvio, (req, res) => {
  const { nome, matricula, status, dataIngresso, dataConclusao ,periodo_ingresso} = req.body;
  const dataConclusaoFinal = dataConclusao === '' ? null : dataConclusao;
  console.log('Rota /alunos foi chamada!');
  console.log(req.body);

  db.query(
    'INSERT INTO alunos (nome, matricula, status, dataIngresso, dataConclusao, periodo_ingresso) VALUES (?, ?, ?, ?, ?, ?)',
    [nome, matricula, status, dataIngresso, dataConclusaoFinal,periodo_ingresso],
    (erro, resultado) => {
      if (erro) {
        console.log(erro);
        res.status(500).json({ erro: 'Erro ao cadastrar aluno' });
      } else {
        res.status(200).json({ mensagem: 'Aluno cadastrado com sucesso!', id: resultado.insertId });
      }
    }
  );
});

app.post('/coordenador/login', (req, res) => {
  const { email, senha } = req.body;

  db.query('SELECT * FROM coordenador WHERE email = ?', [email], async (erro, resultados) => {
    if (erro) {
      console.log('ERRO:', erro);
      return res.status(500).json({ erro: 'Erro ao buscar coordenador.' });
    }

    if (resultados.length === 0) {
      return res.status(401).json({ erro: 'Email ou senha incorretos.' });
    }

    const coordenador = resultados[0];
    const senhaCorreta = await bcrypt.compare(senha, coordenador.senha);

    if (!senhaCorreta) {
      return res.status(401).json({ erro: 'Email ou senha incorretos.' });
    }

    const token = jwt.sign(
      { id: coordenador.id, email: coordenador.email },
      SEGREDO_JWT,
      { expiresIn: '8h' }
    );

    res.status(200).json({ mensagem: 'Login realizado com sucesso!', token, nome: coordenador.nome });
  });
});

app.get('/alunos', (req, res) => {
  db.query('SELECT * FROM alunos', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar alunos' });
    } else {
      res.status(200).json(resultado);
    }
  });

});

app.get('/historico', (req, res) => {
  db.query('SELECT * FROM historico_academico', (erro, resultado) => {
    console.log('Rota /historico foi chamada!',req.body);
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar histórico acadêmico' });
    } else {
      res.status(200).json(resultado);
    }
  });
});

app.post('/historico', (req, res) => {
  const { aluno_id, periodo, trancou, disciplinas_reprovadas } = req.body;

  db.query(
    "SELECT id FROM alunos WHERE id = ? AND validacao = 'pendente'",
    [aluno_id],
    (erro, r) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao verificar aluno' });
      if (r.length === 0) return res.status(403).json({ erro: 'Aluno não encontrado ou já validado.' });

      db.query(
        'INSERT INTO historico_academico (aluno_id, periodo, trancou, disciplinas_reprovadas) VALUES (?,?,?,?)',
        [aluno_id, periodo, trancou, JSON.stringify(disciplinas_reprovadas)],
        (erro2, resultado) => {
          if (erro2) return res.status(500).json({ erro: 'Erro ao cadastrar histórico acadêmico' });
          res.status(200).json({ mensagem: 'Histórico acadêmico cadastrado com sucesso!', id: resultado.insertId });
        }
      );
    }
  );
});

app.get('/dadosinstitucional', (req, res) => {
  db.query('SELECT * FROM dadosinstitucional', (erro, resultado) => {
    console.log('Rota /dados foi chamada!',req.body);
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar dados institucional' });
    } else {
      res.status(200).json(resultado);
    }
  });
});

app.post('/dadosinstitucional', upload.single('arquivo'), (req, res) => {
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

app.post('/egresso', limiteEnvio, (req, res) => {
  const {
    nome,
    matricula,
    status,
    dataIngresso,
    dataConclusao,
    cargo_atual,
    modalidade,
    nivel_cargo,
    localizacao,
    cargo_alinhado_area
  } = req.body;

  const dataIngressoFinal = dataIngresso === '' ? null : dataIngresso;
  const dataConclusaoFinal = dataConclusao === '' ? null : dataConclusao;

  console.log('Rota /egressos foi chamada!', req.body);

  db.query(
    'INSERT INTO egresso (nome, matricula, status, dataIngresso, dataConclusao, cargo_atual, modalidade,nivel_cargo,localizacao,cargo_alinhado_area) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [nome, matricula, status, dataIngressoFinal, dataConclusaoFinal, cargo_atual, modalidade,nivel_cargo,localizacao,cargo_alinhado_area],
    (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao cadastrar egresso' });
      } else {
        console.log('SUCESSO:', resultado);
        res.status(201).json({ mensagem: 'Egresso cadastrado com sucesso!', id: resultado.insertId });
      }
    }
  );
});

app.get('/egresso', (req, res) => {
  db.query('SELECT * FROM egresso', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar egresso' });
    } else {
      res.status(200).json(resultado);
    }
  });

});


app.post('/situacaodiscente', upload.single('arquivo'), (req, res) => {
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

app.get('/situacaodiscente', (req, res) => {
  db.query('SELECT * FROM situacaodiscente', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar situação discente' });
    } else {
      res.status(200).json(resultado);
    }
  });
});

app.post('/discente', upload.single('arquivo'), (req, res) => {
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

// alunos: ingresso + status
app.get('/api/discente', (req, res) => {
  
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
app.get('/api/matriculas', (req, res) => {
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
 
app.get('/alunos/alem-do-prazo', (req, res) => {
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

app.post('/discente-sexo', upload.single('arquivo'), (req, res) => {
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

app.get('/api/ativos-por-ano', (req, res) => {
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

app.post('/depoimentos', limiteEnvio, (req, res) => {
  const { tipo, texto } = req.body;

  const tipoNormalizado = (tipo || '').toString().trim().toLowerCase();
  if (!['egresso', 'aluno'].includes(tipoNormalizado)) {
    return res.status(400).json({ erro: 'Tipo deve ser "egresso" ou "aluno".' });
  }
  if (!texto || !texto.trim()) {
    return res.status(400).json({ erro: 'O depoimento não pode estar vazio.' });
  }

  db.query(
    'INSERT INTO depoimentos (tipo, texto) VALUES (?, ?)',
    [tipoNormalizado, texto.trim().slice(0, 1000)],
    (erro, resultado) => {
      if (erro) {
        console.log('ERRO:', erro);
        return res.status(500).json({ erro: 'Erro ao cadastrar depoimento', detalhe: erro.sqlMessage });
      }
      res.status(201).json({ mensagem: 'Depoimento cadastrado!', id: resultado.insertId });
    }
  );
});

app.get('/depoimentos', (req, res) => {
  db.query(
    "SELECT id, tipo, texto FROM depoimentos WHERE validacao = 'aprovado' ORDER BY id DESC",
    (erro, resultado) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao buscar depoimentos' });
      res.status(200).json(resultado);
    }
  );
});

app.post('/egressoconcluido', upload.single('arquivo'), (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const egressoconcluido= workbook.SheetNames[0];
    const planilha = workbook.Sheets[egressoconcluido];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    const linhasFiltradas = linhas.filter((linha) =>
      linha.status === 'CONCLUÍDO' 
    );

    if (linhasFiltradas.length === 0) {
      return res.status(400).json({ erro: 'Nenhuma linha válida (CONCLUÍDO) encontrada na planilha.' });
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

    const sql = 'INSERT INTO egressoconcluido (ano,	periodo,	ano_ingresso,	periodo_ingresso,	id_discente_mascarado,	vinculo,	status) VALUES ?';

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

const norm = (s) =>
  (s ?? '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();

app.post('/egresso-institucional', upload.single('arquivo'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ erro: 'Arquivo não recebido. O campo deve se chamar "arquivo".' });
    }

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const planilha = workbook.Sheets[workbook.SheetNames[0]];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    // acha as colunas pelo nome, ignorando acento, maiúscula e espaços
    const chaves = Object.keys(linhas[0] || {});
    const colStatus = chaves.find((k) => norm(k).includes('STATUS'));
    const colId = chaves.find((k) => norm(k).includes('ID_DISCENTE'));

    const concluidos = linhas.filter(
      (l) => colId && l[colId] && norm(l[colStatus]).startsWith('CONCLU')
    );

    if (concluidos.length === 0) {
      return res.status(400).json({
        erro: 'Nenhum discente concluído encontrado.',
        totalLinhas: linhas.length,
        colunasEncontradas: chaves,
        colunaStatusUsada: colStatus,
        colunaIdUsada: colId,
        valoresDeStatus: [...new Set(linhas.map((l) => l[colStatus]))].slice(0, 20),
      });
    }

    const valores = concluidos.map((l) => [
      l[colId],
      l.sexo ?? null,
      l.ano_ingresso ?? null,
      l.periodo_ingresso ?? null,
      l[colStatus],
      l.ano_conclusao ?? null,
    ]);

    const sql = `
      INSERT INTO egresso_institucional
        (id_discente_mascarado, sexo, ano_ingresso, periodo_ingresso, status_atual, ano_conclusao)
      VALUES ?
      ON DUPLICATE KEY UPDATE
        sexo = VALUES(sexo),
        ano_ingresso = VALUES(ano_ingresso),
        periodo_ingresso = VALUES(periodo_ingresso),
        status_atual = VALUES(status_atual),
        ano_conclusao = COALESCE(VALUES(ano_conclusao), ano_conclusao)
    `;

    db.query(sql, [valores], (erro) => {
      if (erro) {
        console.log('ERRO:', erro);
        return res.status(500).json({ erro: 'Erro ao importar egressos', detalhe: erro.sqlMessage });
      }

      // preenche o ano de conclusão com o último ano de matrícula, onde estiver vazio
      const sqlAno = `
        UPDATE egresso_institucional e
        JOIN (
          SELECT id_discente_mascarado, MAX(ano_matricula) AS ano
          FROM dadosinstitucional
          GROUP BY id_discente_mascarado
        ) m ON m.id_discente_mascarado = e.id_discente_mascarado
        SET e.ano_conclusao = m.ano
        WHERE e.ano_conclusao IS NULL
      `;
      db.query(sqlAno, (erro2) => {
        if (erro2) console.log('Aviso ao deduzir ano de conclusão:', erro2.sqlMessage);
        res.status(200).json({
          mensagem: `${concluidos.length} egressos importados de ${linhas.length} linhas.`,
        });
      });
    });
  } catch (erro) {
    console.log('ERRO ao processar arquivo:', erro);
    res.status(500).json({ erro: 'Erro ao processar o arquivo enviado.' });
  }
});

// concluídos por ano, com divisão por sexo
app.get('/egresso-institucional/por-ano', (req, res) => {
  const sql = `
    SELECT
      ano_conclusao AS ano,
      COUNT(*) AS quantidade,
      SUM(UPPER(sexo) IN ('F', 'FEMININO')) AS feminino,
      SUM(UPPER(sexo) IN ('M', 'MASCULINO')) AS masculino
    FROM egresso_institucional
    WHERE ano_conclusao IS NOT NULL
    GROUP BY ano_conclusao
    ORDER BY ano_conclusao
  `;
  db.query(sql, (erro, resultado) => {
    if (erro) {
      console.error(erro);
      return res.status(500).json({
        erro: 'Erro ao buscar egressos por ano',
        detalhe: erro.sqlMessage,
      });
    }
    res.status(200).json(resultado);
  });
});

app.get('/noticias', (req, res) => {
  db.query('SELECT * FROM noticias ORDER BY criado_em DESC', (erro, resultado) => {
    if (erro) return res.status(500).json({ erro: 'Erro ao buscar notícias' });
    res.status(200).json(resultado);
  });
});

const SEGREDO_JWT = 'Picanha-saladinha-48589';

function verificarToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({ erro: 'Token não fornecido.' });
  }

  const token = authHeader.split(' ')[1]; 

  jwt.verify(token, SEGREDO_JWT, (erro, dadosDecodificados) => {
    if (erro) {
      return res.status(401).json({ erro: 'Token inválido ou expirado.' });
    }
    req.coordenador = dadosDecodificados;
    next();
  });
}

app.use(verificarToken);

app.get('/coordenador', verificarToken, (req, res) => {
  db.query('SELECT id, nome, email FROM coordenador', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar coordenadores.' });
    } else {
      res.status(200).json(resultado);
    }
  });
});

app.post('/coordenador/cadastro', async (req, res) => {
  const { nome, email, senha } = req.body;

  try {
    const senhaHash = await bcrypt.hash(senha, 10);

    db.query(
      'INSERT INTO coordenador (nome, email, senha) VALUES (?, ?, ?)',
      [nome, email, senhaHash],
      (erro, resultado) => {
        if (erro) {
          console.log('ERRO:', erro);
          if (erro.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ erro: 'Esse email já está cadastrado.' });
          }
          return res.status(500).json({ erro: 'Erro ao cadastrar coordenador.' });
        }
        console.log('SUCESSO:', resultado);
        res.status(201).json({ mensagem: 'Coordenador cadastrado com sucesso!', id: resultado.insertId });
      }
    );
  } catch (erro) {
    console.log('ERRO ao gerar hash:', erro);
    res.status(500).json({ erro: 'Erro ao processar senha.' });
  }
});

// pendentes e validação (mesmas rotas para alunos, egresso e depoimentos)
['alunos', 'egresso', 'depoimentos'].forEach((tabela) => {
  app.get(`/${tabela}/pendentes`, (req, res) => {
    db.query(`SELECT * FROM ${tabela} WHERE validacao = 'pendente'`, (erro, resultado) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao buscar pendentes' });
      res.status(200).json(resultado);
    });
  });

  app.patch(`/${tabela}/:id/validacao`, (req, res) => {
    const { validacao } = req.body;
    if (!['aprovado', 'rejeitado'].includes(validacao)) {
      return res.status(400).json({ erro: 'Use "aprovado" ou "rejeitado".' });
    }
    db.query(`UPDATE ${tabela} SET validacao = ? WHERE id = ?`, [validacao, req.params.id], (erro, r) => {
      if (erro) return res.status(500).json({ erro: 'Erro ao validar' });
      if (r.affectedRows === 0) return res.status(404).json({ erro: 'Registro não encontrado' });
      res.status(200).json({ mensagem: `Registro ${validacao}.` });
    });
  });
});

// atualizar cadastro de aluno
app.put('/alunos/:id', (req, res) => {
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

// cadastrar notícia
app.post('/noticias', (req, res) => {
  const { titulo, texto } = req.body;
  if (!titulo?.trim() || !texto?.trim()) {
    return res.status(400).json({ erro: 'Título e texto são obrigatórios.' });
  }
  db.query('INSERT INTO noticias (titulo, texto) VALUES (?, ?)', [titulo.trim(), texto.trim()], (erro, r) => {
    if (erro) return res.status(500).json({ erro: 'Erro ao cadastrar notícia' });
    res.status(201).json({ mensagem: 'Notícia cadastrada!', id: r.insertId });
  });
});

