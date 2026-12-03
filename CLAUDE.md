# CLAUDE.md

Totem de Recarga da Carteirinha da UFMG. Node 26 LTS (`.nvmrc`), Next 16, React 19, PostgreSQL 19 + Drizzle. Dois pacotes npm independentes, cada um com seu `package-lock.json`: `backend/` (API Express) e `frontend/` (Next.js). O `package.json` da raiz só existe para o Husky.

Plano de atualização: @docs/plano-ai-first.md
Padrões de código: @CODING_STANDARDS.md

## Comandos

Rode dentro de `backend/` ou de `frontend/`:

| Comando | backend | frontend |
|---|---|---|
| `npm run dev` | nodemon: recompila e reinicia na porta 3001 | `next dev` na porta 3000 |
| `npm run lint` | ESLint 9 + `prettier --check` | ESLint 9 + `prettier --check` |
| `npm run format` | `prettier --write src` | `prettier --write src` |
| `npm run typecheck` | `tsc --noEmit` | `next typegen && tsc --noEmit` |
| `npm test` | Vitest, só unidade (sem banco) | Vitest (jsdom + Testing Library) |
| `npm run test:integration` | Vitest contra o Postgres real (`totem_test`) | — |
| `npm run test:e2e` | — | Playwright: sobe API (3101) e Next (3100) contra o `totem_test` e roda o fluxo crítico. Não rode junto com o `dev` do backend nem com `test:integration` (mesmo `dist` e mesmo banco) |
| `npm run db:generate` | gera migração em `drizzle/` a partir de `src/db/schema.ts` | — |
| `npm run db:migrate` / `db:seed` | aplica as migrações / insere o Usuário de exemplo | — |

Pilha completa em Docker: `cp .env.example .env && docker compose up --build` na raiz sobe Postgres, migração e seed (serviço `migrate`), API (sem porta exposta) e Totem em http://localhost:3000.

Para desenvolver: `docker compose up -d --wait postgres` sobe só o Postgres na porta **5433** (a 5432 é de outro projeto nesta máquina), com os bancos `totem` e `totem_test`. Os testes de integração nunca usam mock de banco. O `.env` da raiz precisa de `TOTEM_API_KEY` mesmo para subir só o Postgres (o compose valida o arquivo inteiro).

Deploy na AWS (`infra/`, Terraform, ADR 0003): CloudFront → EC2 com o mesmo compose. Toda ação na conta AWS (`apply`, `destroy`) é do Arthur; o Claude só roda `terraform fmt`/`validate`. Passos em `infra/README.md`.

CI (`.github/workflows/ci.yml`): backend e frontend (lint, typecheck, testes, build), integração e e2e contra Postgres, build das imagens, `terraform fmt`/`validate` da `infra/`, gitleaks, Semgrep e título do PR. Actions fixadas por SHA.

Variáveis de ambiente: copie `backend/.env.example` para `backend/.env` e `frontend/.env.example` para `frontend/.env`. `TOTEM_API_KEY` precisa ser igual nos dois. As do backend são validadas com Zod em `backend/src/env.ts` (valor inválido impede a API de subir); as do frontend em `frontend/src/server/api-proxy.ts`.

- **O navegador nunca chama a API.** Ele chama o BFF (`frontend/src/app/api/...`, route handlers do Next), e só o servidor do Next conhece `API_URL` e `TOTEM_API_KEY` (ADR 0002). Nunca use `NEXT_PUBLIC_` para essas variáveis.
- Mensagens de erro ao Usuário em português; o Zod do backend usa `z.locales.ptBR()`.

O pre-commit (Husky) roda `gitleaks protect --staged`. O `gitleaks` precisa estar instalado (`winget install Gitleaks.Gitleaks`).

## Particularidades que o código não mostra

- **Dinheiro em centavos inteiros** (`balanceCents`, `amountCents`). Nunca use float para Saldo. A conversão para reais só acontece na exibição (`formatBalanceValue` no frontend).
- **Vocabulário:** use os termos de `CONTEXT.md` (Usuário, Carteirinha, Número de série, Saldo, Recarga, Totem, Sessão de atendimento). "Servidor" quer dizer funcionário da UFMG; o backend é a **API**.
- A tag `monografia-original` marca a versão descrita em `docs/monografia.pdf`.
- Código em inglês; commits, PRs, comentários e docs em português.
