# CLAUDE.md

Totem de Recarga da Carteirinha da UFMG. Node 26 LTS (`.nvmrc`), Next 16, React 19. Dois pacotes npm independentes, cada um com seu `package-lock.json`: `backend/` (API Express) e `frontend/` (Next.js). O `package.json` da raiz só existe para o Husky.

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
| `npm test` | Vitest (ambiente node) | Vitest (jsdom + Testing Library) |

Variáveis de ambiente do backend: copie `backend/.env.example` para `backend/.env`. Elas são validadas com Zod em `backend/src/env.ts`; valor inválido impede a API de subir.

O pre-commit (Husky) roda `gitleaks protect --staged`. O `gitleaks` precisa estar instalado (`winget install Gitleaks.Gitleaks`).

## Particularidades que o código não mostra

- **Dinheiro em centavos inteiros** (`balanceCents`, `amountCents`). Nunca use float para Saldo. A conversão para reais só acontece na exibição (`formatBalanceValue` no frontend). A migração de float para centavos acontece na Fase 2.
- **Vocabulário:** use os termos de `CONTEXT.md` (Usuário, Carteirinha, Número de série, Saldo, Recarga, Totem, Sessão de atendimento). "Servidor" quer dizer funcionário da UFMG; o backend é a **API**.
- A tag `monografia-original` marca a versão descrita em `docs/monografia.pdf`.
- Código em inglês; commits, PRs, comentários e docs em português.
