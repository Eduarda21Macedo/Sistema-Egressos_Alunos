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

## Modelo de dados

O banco tem duas camadas:

- **Aplicação:** `usuario`, `coordenador`, `aluno`, `egresso`, `historico_academico`, `depoimento`, `noticias`.
- **Institucional (dados mascarados):** `inst_discente`, `inst_situacao_periodo`, `inst_matricula_componente`, `inst_importacao`.

```mermaid
erDiagram
    usuario ||--o| coordenador : "é"
    usuario ||--o| aluno : "possui"
    usuario ||--o{ noticias : "escreve"
    aluno ||--o{ historico_academico : "pertence a"
    aluno ||--o| egresso : "também é"
    aluno ||--o{ depoimento : "escreve"
    inst_discente ||--o{ inst_situacao_periodo : "tem situação em"
    inst_discente ||--o{ inst_matricula_componente : "matriculado em"
```
# Como executar

## 1. Banco de dados (MySQL 8)

O back conecta em `localhost:3306`, usuário `usuario`, senha `*****`, banco `sistema_egresso` (ver `back/db.js`).

1. Crie o banco, se ainda não existir:
   ```sql
   CREATE DATABASE IF NOT EXISTS sistema_egresso CHARACTER SET utf8mb4;
   ```
2. Rode o script das tabelas `inst_*` (`inst_discente`, `inst_situacao_periodo`, `inst_matricula_componente`, `inst_importacao`, `inst_status_matricula` + os `INSERT` do mapeamento de status). A tabela `usuario` precisa existir antes, por causa da chave estrangeira de `inst_importacao`.
3. Os indicadores novos dependem da tabela `inst_status_matricula` preenchida. Se aparecer um status novo no CSV, basta inserir a linha com a categoria dele; não precisa mexer no código.

## 2. Back-end (porta 3001)

```bash
cd back
npm install
node server.js
```

Deve aparecer `Conectado ao DB!`.

Para criar o coordenador (usado para importar os CSVs):

```bash
node scripts/criarCoordenador.js
```

## 3. Front-end

```bash
cd front
npm install
npm run dev
```

Abra o endereço que o Vite mostrar (normalmente `http://localhost:5173`).

## 4. Importar os dados

1. Entre como coordenador no front.
2. Vá em **Importar dados** e envie, nesta ordem: `discente.csv`, `discentes_por_situacao_e_periodo.csv`, `matricula_componente_discente.csv`.
3. Abra o **Dashboard**.

