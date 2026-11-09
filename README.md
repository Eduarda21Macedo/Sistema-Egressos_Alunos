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

