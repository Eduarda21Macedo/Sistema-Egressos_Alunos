-- Schema do Sistema de Egressos para PostgreSQL (Supabase).
-- Rode uma vez no SQL Editor do Supabase (ou: psql "$DATABASE_URL" -f database/schema.sql).
-- O script pode ser rodado de novo sem erro: só cria o que não existe.

-- =====================================================================
-- Usuários da plataforma
-- =====================================================================

CREATE TABLE IF NOT EXISTS usuario (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nome       varchar(255) NOT NULL,
  email      varchar(255) NOT NULL UNIQUE,  -- gravado sempre em minúsculas
  senha      varchar(255) NOT NULL,              -- hash bcrypt
  matricula  varchar(10)  NOT NULL UNIQUE,
  criado_em  timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coordenador (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id  integer NOT NULL UNIQUE REFERENCES usuario(id) ON DELETE CASCADE,
  cpf         varchar(14) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS aluno (
  id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id        integer NOT NULL UNIQUE REFERENCES usuario(id) ON DELETE CASCADE,
  sexo              varchar(20),
  ano_ingresso      integer NOT NULL CHECK (ano_ingresso BETWEEN 1950 AND 2100),
  -- sempre no formato ANO.PERÍODO, ex.: 2026.1 (o ano tem que bater com ano_ingresso)
  periodo_ingresso  varchar(6) NOT NULL CHECK (periodo_ingresso ~ '^[0-9]{4}\.[12]$'),
  data_ingresso     date NOT NULL,
  status            varchar(10) NOT NULL DEFAULT 'ATIVO'
                    CHECK (status IN ('ATIVO','TRANCADO','JUBILADO','EVADIDO','DESLIGADO','CONCLUIDO','ABANDONO')),
  validacao         varchar(10) NOT NULL DEFAULT 'DEPENDENTE'
                    CHECK (validacao IN ('DEPENDENTE','VALIDADO','INVALIDO')),
  criado_em         timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT aluno_periodo_bate_com_ano CHECK (left(periodo_ingresso, 4)::int = ano_ingresso)
);

CREATE TABLE IF NOT EXISTS egresso (
  id                      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aluno_id                integer NOT NULL UNIQUE REFERENCES aluno(id) ON DELETE CASCADE,
  status_empregabilidade  boolean NOT NULL,
  localizacao             varchar(13) NOT NULL CHECK (localizacao IN ('NACIONAL','INTERNACIONAL')),
  cargo_alinhado_area     boolean,
  modalidade              varchar(10) CHECK (modalidade IN ('PRESENCIAL','REMOTO','HIBRIDO')),
  cargo_atual             varchar(100),
  nivel_cargo             varchar(10) NOT NULL DEFAULT 'NAOATUA'
                          CHECK (nivel_cargo IN ('NAOATUA','ESTAGIO','JUNIOR','PLENO','SENIOR','GERENCIA')),
  data_conclusao          date NOT NULL
);

CREATE TABLE IF NOT EXISTS historico_academico (
  id                      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aluno_id                integer NOT NULL REFERENCES aluno(id) ON DELETE CASCADE,
  periodo                 varchar(10) NOT NULL,
  trancou                 boolean NOT NULL DEFAULT false,
  disciplinas_reprovadas  jsonb NOT NULL DEFAULT '[]'::jsonb
);
CREATE INDEX IF NOT EXISTS idx_historico_aluno ON historico_academico (aluno_id);

CREATE TABLE IF NOT EXISTS depoimento (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  aluno_id   integer NOT NULL REFERENCES aluno(id) ON DELETE CASCADE,
  texto      text NOT NULL,
  tipo       varchar(10) NOT NULL CHECK (tipo IN ('aluno','egresso')),
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_depoimento_aluno ON depoimento (aluno_id);

CREATE TABLE IF NOT EXISTS noticias (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  autor_id   integer NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  texto      text NOT NULL,
  tipo       varchar(10) NOT NULL CHECK (tipo IN ('noticia','evento','aviso')),
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_noticias_autor ON noticias (autor_id);

-- =====================================================================
-- Dados institucionais (importados dos CSVs)
-- =====================================================================

CREATE TABLE IF NOT EXISTS inst_discente (
  id_discente_mascarado  integer PRIMARY KEY,
  sexo                   varchar(20),
  ano_ingresso           integer NOT NULL,
  periodo_ingresso       smallint NOT NULL,
  status_atual           varchar(30) NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_inst_discente_status ON inst_discente (status_atual);

CREATE TABLE IF NOT EXISTS inst_situacao_periodo (
  id_discente_mascarado  integer NOT NULL REFERENCES inst_discente(id_discente_mascarado),
  ano                    integer NOT NULL,
  periodo                smallint NOT NULL,
  vinculo                varchar(20) NOT NULL,
  status                 varchar(30) NOT NULL,
  PRIMARY KEY (id_discente_mascarado, ano, periodo)
);
CREATE INDEX IF NOT EXISTS idx_inst_situacao_status ON inst_situacao_periodo (status, ano, periodo);

CREATE TABLE IF NOT EXISTS inst_matricula_componente (
  id                     bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  id_discente_mascarado  integer NOT NULL REFERENCES inst_discente(id_discente_mascarado),
  codigo_componente      varchar(20)  NOT NULL,
  nome_componente        varchar(150) NOT NULL,
  ano_matricula          integer  NOT NULL,
  periodo_matricula      smallint NOT NULL,
  status_matricula       varchar(40) NOT NULL,
  ocorrencia             smallint NOT NULL DEFAULT 1,
  CONSTRAINT uq_inst_matricula UNIQUE
    (id_discente_mascarado, codigo_componente, ano_matricula, periodo_matricula, status_matricula, ocorrencia)
);
CREATE INDEX IF NOT EXISTS idx_inst_matricula_componente ON inst_matricula_componente (codigo_componente);
CREATE INDEX IF NOT EXISTS idx_inst_matricula_ano ON inst_matricula_componente (ano_matricula, status_matricula);

CREATE TABLE IF NOT EXISTS inst_status_matricula (
  status_matricula  varchar(40) PRIMARY KEY,
  categoria         varchar(20) NOT NULL
);

CREATE TABLE IF NOT EXISTS inst_importacao (
  id                integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  arquivo           varchar(100) NOT NULL,
  tipo              varchar(30)  NOT NULL,
  linhas_lidas      integer,
  linhas_inseridas  integer,
  linhas_ignoradas  integer,
  criado_por        integer REFERENCES usuario(id) ON DELETE SET NULL,
  criado_em         timestamptz NOT NULL DEFAULT now()
);

-- Mapeamento dos status de matrícula. Status novo no CSV: basta inserir uma linha aqui.
INSERT INTO inst_status_matricula (status_matricula, categoria) VALUES
  ('APROVADO', 'APROVADO'),
  ('CUMPRIU', 'APROVEITAMENTO'),
  ('CUMPRIU SEM NOTAS', 'APROVEITAMENTO'),
  ('DISPENSADO', 'APROVEITAMENTO'),
  ('MATRICULADO', 'EM_CURSO'),
  ('CANCELADO', 'NAO_CURSADO'),
  ('DESISTENCIA', 'NAO_CURSADO'),
  ('EXCLUIDA', 'NAO_CURSADO'),
  ('INDEFERIDO', 'NAO_CURSADO'),
  ('TRANCADO', 'NAO_CURSADO'),
  ('REP. FALTA', 'REPROVADO'),
  ('REPROVADO', 'REPROVADO'),
  ('REPROVADO POR MÉDIA E POR FALTAS', 'REPROVADO')
ON CONFLICT (status_matricula) DO NOTHING;

-- =====================================================================
-- Segurança no Supabase
-- =====================================================================
-- O front NÃO fala com o banco: só o Express, conectado com o usuário dono das tabelas.
-- Ligar o RLS sem nenhuma política bloqueia a API REST automática do Supabase
-- (chaves anon/authenticated), que senão exporia senhas e dados por aluno.
ALTER TABLE usuario                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE coordenador               ENABLE ROW LEVEL SECURITY;
ALTER TABLE aluno                     ENABLE ROW LEVEL SECURITY;
ALTER TABLE egresso                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE historico_academico       ENABLE ROW LEVEL SECURITY;
ALTER TABLE depoimento                ENABLE ROW LEVEL SECURITY;
ALTER TABLE noticias                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE inst_discente             ENABLE ROW LEVEL SECURITY;
ALTER TABLE inst_situacao_periodo     ENABLE ROW LEVEL SECURITY;
ALTER TABLE inst_matricula_componente ENABLE ROW LEVEL SECURITY;
ALTER TABLE inst_status_matricula     ENABLE ROW LEVEL SECURITY;
ALTER TABLE inst_importacao           ENABLE ROW LEVEL SECURITY;

-- =====================================================================
-- Atualização do próprio cadastro (também em migracoes/002_atualizacao_cadastro.sql)
-- =====================================================================
ALTER TABLE aluno ADD COLUMN IF NOT EXISTS informacao_complementar text;
ALTER TABLE aluno DROP CONSTRAINT IF EXISTS aluno_informacao_complementar_tamanho;
ALTER TABLE aluno ADD CONSTRAINT aluno_informacao_complementar_tamanho
  CHECK (char_length(informacao_complementar) <= 2000);

-- Quando o próprio usuário atualizou o cadastro pela última vez (nulo = nunca)
ALTER TABLE aluno ADD COLUMN IF NOT EXISTS atualizado_em timestamptz;

-- Histórico: uma linha por atualização, só com os campos que mudaram.
-- alteracoes = { "campo": { "de": valor_antigo, "para": valor_novo }, ... }
CREATE TABLE IF NOT EXISTS cadastro_atualizacao (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  usuario_id  integer NOT NULL REFERENCES usuario(id) ON DELETE CASCADE,
  alteracoes  jsonb NOT NULL,
  alterado_em timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_cadastro_atualizacao_usuario ON cadastro_atualizacao (usuario_id, alterado_em DESC);

-- Mesma proteção das outras tabelas: só a API Express acessa.
ALTER TABLE cadastro_atualizacao ENABLE ROW LEVEL SECURITY;
