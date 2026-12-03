# Plataforma de Acompanhamento de Indicadores do Curso de Ciência da Computação

Sistema de Indicadores  para acompanhar a trajetória acadêmica de discentes e a inserção profissional de egressos, com indicadores de apoio à gestão do curso.

## Objetivo

Centralizar dados institucionais (matrículas, situação por período, componentes cursados) e dados de discentes e egressos (cadastro, situação profissional, depoimentos) para calcular indicadores acadêmicos e de empregabilidade.

## Perfis de usuário

- **Coordenador:** publica comunicados, importa dados institucionais e acompanha indicadores.
- **Aluno:** mantém seu cadastro e escreve depoimentos.
- **Egresso:** aluno que concluiu o curso; atualiza sua situação profissional.
- **Visitante:** vê dados abertos e depoimentos públicos.

## Funcionalidades

- Login de usuários
- Cadastro e validação de alunos
- Cadastro e atualização de egressos
- Depoimentos e notícias
- Importação de arquivos institucionais (com registro de linhas lidas, inseridas e ignoradas)
- Painel de indicadores e dados abertos

## Indicadores

| Indicador | Suporte no banco |
|---|---|
| Tempo médio de integralização | Sim |
| Tempo médio e mediana de conclusão | Sim |
| Retenção por disciplina | Sim |
| Trancamento semestral | Sim |
| Discentes críticos | Parcial |
| Discentes além do prazo | Parcial |
| Tempo médio para inserção no mercado | Não |
| Evasão por empregabilidade | Parcial |
| Trabalho remoto / internacional | Sim |
| Alinhamento do cargo | Sim |
| TSG (taxa de sucesso na graduação) | Sim |
| Semestre de evasão | Sim |
| Participação feminina no ingresso | Sim |


# Arquitetura

| Parte | Pasta | Onde roda |
|---|---|---|
| Front (React + Vite) | `sistema-egressos-alunos/` | GitHub Pages |
| API (Express) | `backend-sistema-egressos/` | Render (plano grátis) |
| Banco (PostgreSQL) | `backend-sistema-egressos/database/schema.sql` | Supabase (plano grátis) |

O front só fala com a API; só a API fala com o banco.

**Limites dos planos grátis:** a API no Render "dorme" depois de 15 min sem acesso e leva cerca de 1 min para acordar no acesso seguinte. O projeto do Supabase pausa depois de uma semana sem atividade (reative no painel).

# Como executar localmente

## 1. Banco

Use um Postgres (o do Supabase ou um local) e rode `backend-sistema-egressos/database/schema.sql` nele (no Supabase: **SQL Editor**, cole o arquivo e clique em **Run**). O script pode ser rodado de novo sem problema.

## 2. API (porta 3001)

```bash
cd backend-sistema-egressos
cp .env.example .env     # preencha DATABASE_URL e JWT_SECRET
npm install
npm run dev
```

Deve aparecer `Conectado ao banco!`. Para criar o primeiro coordenador:

```bash
npm run criar-coordenador -- "Nome" email@exemplo.com "senha-com-8+" matricula 000.000.000-00
```

## 3. Front

```bash
cd sistema-egressos-alunos
npm install
npm run dev
```

Abra `http://localhost:5173`. Sem `VITE_API_URL`, o front usa `http://localhost:3001`.

## 4. Importar os dados institucionais

Entre como coordenador, vá em **Importar Dados** e envie `discente.csv`, `discentes_por_situacao_e_periodo.csv` e `matricula_componente_discente.csv` (juntos, em qualquer ordem).

Para trazer os dados que já estavam no MySQL antigo, em vez de reimportar os CSVs:

```bash
cd backend-sistema-egressos
MYSQL_URL="mysql://usuario:senha@localhost:3306/sistema_egresso" npm run migrar-mysql
```

O script copia só as tabelas `inst_*` (apaga e recopia as do Postgres) e confere as contagens. Usuários, alunos, egressos, notícias e depoimentos não são copiados.

# Deploy

## 1. Supabase (banco)

1. Crie um projeto em [supabase.com](https://supabase.com) e guarde a senha do banco.
2. **SQL Editor** → cole `backend-sistema-egressos/database/schema.sql` → **Run**.
3. **Project Settings → Database → Connection string → Session pooler**: copie a URL e troque `[YOUR-PASSWORD]` pela senha. Essa é a `DATABASE_URL`.
4. (Opcional) Rode `npm run migrar-mysql` com essa `DATABASE_URL` no `.env` para levar os dados do MySQL.
5. Crie o coordenador com `npm run criar-coordenador` (também com a `DATABASE_URL` do Supabase no `.env`).

O schema liga o RLS em todas as tabelas sem nenhuma política: a API REST automática do Supabase fica bloqueada e só a API Express (que conecta como dona das tabelas) acessa os dados.

## 2. Render (API)

1. Em [render.com](https://render.com): **New → Blueprint** e escolha este repositório (usa o `render.yaml`).
2. Cole a `DATABASE_URL` quando ele pedir. O `JWT_SECRET` é gerado sozinho.
3. Confira o `CORS_ORIGIN` (endereço do GitHub Pages, sem o nome do repositório) e anote a URL do serviço, por exemplo `https://sistema-egressos-api.onrender.com`. Teste em `/saude`.

## 3. GitHub Pages (front)

1. **Settings → Pages → Source: GitHub Actions**.
2. **Settings → Secrets and variables → Actions → Variables → New repository variable**: `VITE_API_URL` = URL do Render.
3. Faça push no `master` (ou rode o workflow **Deploy do front no GitHub Pages** na aba Actions). O site sai em `https://<usuario>.github.io/<repositorio>/`.
