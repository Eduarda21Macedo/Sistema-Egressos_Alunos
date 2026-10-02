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


app.post('/alunos', (req, res) => {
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




app.post('/historico',(req,res)=>{const { aluno_id, periodo, trancou, disciplinas_reprovadas} = req.body;
console.log('Rota /historico foi chamada!', req.body);
db.query  ('INSERT INTO historico_academico (aluno_id, periodo, trancou, disciplinas_reprovadas)VALUES (?,?,?,?)' ,
[aluno_id, periodo, trancou, JSON.stringify(disciplinas_reprovadas)],(erro,resultado)=>{

if (erro) {
      console.log('ERRO:', erro);
        res.status(500).json({ erro: 'Erro ao mostrar histórico acadêmico' });
      } else {
      console.log('SUCESSO:', resultado);

        res.status(200).json({ mensagem: 'Histórico acadêmico cadastrado com sucesso!', id: resultado.insertId });
      }
    }
  );
});


//curl -X POST http://localhost:3001/dadosinstitucional -F "arquivo=@C:\Users\Eduarda Macedo\Downloads\matricula_componente_discente-1785453105844.csv"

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

app.post('/egresso', (req, res) => {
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

const SEGREDO_JWT = 'Picanha-saladinha-12345';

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



app.get('/coordenador', verificarToken, (req, res) => {
  db.query('SELECT id, nome, email FROM coordenador', (erro, resultado) => {
    if (erro) {
      res.status(500).json({ erro: 'Erro ao buscar coordenadores.' });
    } else {
      res.status(200).json(resultado);
    }
  });
});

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

app.post('/discente', upload.single('arquivo'), (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const discente= workbook.SheetNames[0];
    const planilha = workbook.Sheets[discente];
    const linhas = xlsx.utils.sheet_to_json(planilha);

    const linhasFiltradas = linhas.filter((linha) =>
      linha.statu_atual === 'CONCLUÍDO' || linha.status_atual === 'CANCELADO'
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




















//curl -X POST http://localhost:3001/discente -F "arquivo=@C:\Users\Eduarda Macedo\OneDrive\Documentos\dados\discente.csv"