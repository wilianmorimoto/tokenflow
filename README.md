# FrontGen

Plataforma que gera componentes HTML/CSS com inteligência artificial a partir de um design system. O usuário cadastra empresas e seus design systems (cores, tipografia, espaçamentos, raios, alturas e sombras), descreve o componente que precisa, e o FrontGen gera o código já seguindo esses tokens. Projeto de TCC do curso de Análise e Desenvolvimento de Sistemas (Fatec Botucatu).

## Funcionalidades

- **Empresas e design systems:** cadastro com 17 tokens, pré-visualização contextual ao editar cada campo e salvamento automático.
- **Geração de código:** o prompt do usuário e os tokens do design system são enviados ao Gemini, e o código chega em streaming.
- **Preview e código:** o componente roda em um iframe isolado (sem scripts e sem recursos externos), com larguras de celular, tablet e desktop. O código tem destaque de sintaxe, botão de copiar e download em `.html`.
- **Histórico:** lista as gerações concluídas, mostra o código de cada uma e permite excluir do histórico.
- **Segurança:** autenticação com Clerk, isolamento dos dados por usuário, validação de todos os campos no servidor e limite de 10 gerações por minuto por usuário.

## Tecnologias

Next.js (App Router), React, TypeScript, Tailwind CSS, Clerk, Neon (PostgreSQL), Google Gemini (`@google/genai`), highlight.js, Vitest e Vercel.

## Como rodar

Requisitos: [Bun](https://bun.sh) e um banco PostgreSQL no [Neon](https://neon.tech).

```bash
bun install
cp .env.example .env.local   # preencha as variáveis abaixo
bun dev
```

Abra `http://localhost:3000`.

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | Sim | String de conexão do Neon |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Sim | Chave pública do Clerk |
| `CLERK_SECRET_KEY` | Sim | Chave secreta do Clerk |
| `GEMINI_API_KEY` | Sim | Chave da API do Gemini (Google AI Studio) |
| `GEMINI_MODEL` | Não | Modelo principal. Padrão: `gemini-3.8-flash` |
| `GEMINI_FALLBACK_MODEL` | Não | Modelo usado se o principal estiver sobrecarregado. Padrão: `gemini-3.5-flash-lite` |

O arquivo `.env.local` nunca deve ser enviado ao Git.

## Banco de dados

As tabelas principais são `users`, `companies`, `user_companies`, `design_systems` e `prompt_logs`. A exclusão de dados é lógica (coluna `enabled`). A tabela `prompt_logs` precisa da coluna `created_at` e do índice usado pelo limite de gerações:

```sql
ALTER TABLE prompt_logs ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
CREATE INDEX IF NOT EXISTS idx_prompt_logs_user_created ON prompt_logs (id_user, created_at);
```

## Testes

```bash
bun run test
```

Os testes de unidade (Vitest) cobrem a validação dos tokens, a montagem do prompt, a remoção de cercas de markdown no streaming e a validação de ids do histórico.

## Estrutura

```
app/
  api/            rotas: design-systems, generate e history
  components/     componentes compartilhados (modal, botão, visualizador de código)
  empresas/       cadastro de empresas e design systems
  gerar/          workspace de geração
  historico/      histórico de gerações
  lib/            acesso ao banco, validação de tokens, prompt e integração com o Gemini
```

## Deploy

O deploy é feito na Vercel a cada push. Configure as variáveis acima em Settings → Environment Variables e use as chaves de produção do Clerk no ambiente Production.