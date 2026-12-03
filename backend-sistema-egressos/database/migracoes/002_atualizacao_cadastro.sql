-- Atualização do próprio cadastro + pergunta de informação complementar.
-- Para um banco que já existia: rode este arquivo uma vez (SQL Editor do Supabase).
-- Bancos novos já recebem tudo pelo schema.sql. Pode rodar de novo sem erro.

-- Resposta da pergunta final do formulário ("alguma informação complementar?")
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
