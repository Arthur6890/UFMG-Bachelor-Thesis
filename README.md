# Totem de Recarga da Carteirinha da UFMG

[![CI](https://github.com/Arthur6890/UFMG-Bachelor-Thesis/actions/workflows/ci.yml/badge.svg)](https://github.com/Arthur6890/UFMG-Bachelor-Thesis/actions/workflows/ci.yml)

Um **totem de autoatendimento** para recarregar a Carteirinha da UFMG. O Usuário aproxima a Carteirinha, vê o Saldo, escolhe o valor da Recarga e pronto, sem fila no guichê dos restaurantes universitários.

Nasceu como monografia (atividade tecnológica, Sistemas de Informação, DCC/ICEx, UFMG, 2023), de **Arthur Pereira Ramos Amaral**, com orientação do **Prof. Wagner Meira Junior**. O [relatório final](docs/monografia.pdf) descreve a versão da tag [`monografia-original`](https://github.com/Arthur6890/UFMG-Bachelor-Thesis/tree/monografia-original). Desde então, o projeto foi modernizado fase a fase, seguindo o [plano de atualização](docs/plano-ai-first.md).

O vocabulário do domínio (Usuário, Carteirinha, Número de série, Saldo, Recarga, Totem...) está em [CONTEXT.md](CONTEXT.md).

## Antes e depois

| | Monografia (2023) | Hoje |
|---|---|---|
| Banco | MongoDB, Saldo em float | PostgreSQL com Saldo em centavos inteiros e Recarga atômica ([fase 2](docs/aprendizados/fase-2.md)) |
| API | Aberta, valor na URL, aceitava Recarga negativa | Chave do Totem, validação com Zod, rate limit, auditoria ([fase 3](docs/aprendizados/fase-3.md)) |
| Testes | Nenhum | Unidade, integração contra Postgres real e e2e com Playwright ([fases 1](docs/aprendizados/fase-1.md) e [4](docs/aprendizados/fase-4.md)) |
| Como rodar | Node, MongoDB e quatro passos manuais | `docker compose up --build` ([fase 5](docs/aprendizados/fase-5.md)) |
| Qualidade | Sem lint, `dist/` no git | Lint, tipos estritos, gitleaks no pre-commit e CI em todo PR ([fases 0](docs/aprendizados/fase-0.md) e [5](docs/aprendizados/fase-5.md)) |

## Arquitetura

```mermaid
flowchart LR
    browser["Navegador<br/>(tela do Totem)"]
    subgraph next["frontend/ · Next.js 16"]
        pages["Telas<br/>/ → /dados → /recarga → /sucesso"]
        bff["BFF<br/>/api/users/..."]
    end
    api["backend/ · API Express 5"]
    db[("PostgreSQL 19<br/>users, recharges")]

    browser --> pages
    browser -- "fetch, sem chave" --> bff
    bff -- "Authorization: Bearer TOTEM_API_KEY" --> api
    api -- "Drizzle ORM" --> db
```

- **O navegador nunca chama a API.** Ele chama o BFF, as rotas de servidor do próprio Next. Só o servidor do Next conhece a chave do Totem, então ela não aparece no navegador ([ADR 0002](docs/adr/0002-autenticacao-do-totem.md)).
- **A Recarga é uma instrução só:** `UPDATE ... SET balance_cents = balance_cents + $1 ... RETURNING`. Recargas simultâneas não se perdem, e cada tentativa fica registrada na tabela `recharges`.
- **No Docker, a API não tem porta exposta.** Ela só existe na rede interna, onde só o Next fala com ela.

| Parte | Tecnologia | Documentação |
|---|---|---|
| Frontend | Next.js 16 (App Router, `standalone`), React 19, TypeScript, SCSS Modules | [frontend/README.md](frontend/README.md) |
| API | Node 26 LTS, Express 5, Zod 4, helmet, express-rate-limit | [backend/README.md](backend/README.md) |
| Banco | PostgreSQL 19 + Drizzle ORM, migrações versionadas | [backend/README.md](backend/README.md#banco-de-dados) |
| Testes | Vitest, Testing Library, Playwright | [Testes](#testes) |
| Infra | Docker multi-stage, docker-compose, GitHub Actions | [docker-compose.yml](docker-compose.yml), [ci.yml](.github/workflows/ci.yml) |

## Sessão de atendimento

1. **Início (`/`):** o Usuário aproxima a Carteirinha. No protótipo, a leitura NFC é **simulada**: o Número de série é digitado.
2. **Dados (`/dados`):** o Totem busca o Usuário (`GET /api/users/:serialNumber`) e mostra a saudação, o nome e o Saldo. Se der erro (Número de série inexistente, falha de rede), aparece a mensagem, e o botão de tentar de novo quando o erro é temporário.
3. **Recarga (`/recarga`):** o Usuário digita o valor e confirma (`POST /api/users/:serialNumber/recharges`). O botão fica travado durante o envio.
4. **Sucesso (`/sucesso`):** mostra o valor recarregado. "Finalizar" apaga os dados da sessão e volta ao início para o próximo Usuário.

## Como rodar

Pré-requisito: [Docker](https://docs.docker.com/get-docker/) com o Compose (o Docker Desktop já traz os dois).

```bash
git clone https://github.com/Arthur6890/UFMG-Bachelor-Thesis.git
cd UFMG-Bachelor-Thesis
cp .env.example .env
docker compose up --build
```

Abra http://localhost:3000 e use o Número de série **`1`** (Usuário de exemplo criado pelo seed).

O compose sobe, nesta ordem: Postgres → `migrate` (migrações e seed, e termina) → API → Totem. Para parar, use `docker compose down`; para apagar também o banco, `docker compose down -v`.

> A `TOTEM_API_KEY` do `.env.example` é pública e serve só para rodar localmente. Em qualquer deploy, gere outra: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

Para desenvolver com recarga automática (`npm run dev`), suba só o banco com `docker compose up -d --wait postgres` e siga o README de cada pacote: [backend](backend/README.md#como-rodar) e [frontend](frontend/README.md#como-rodar).

## Testes

Os testes rodam fora do Docker e precisam de Node 26 (versão em [.nvmrc](.nvmrc)). Antes do primeiro uso, faça o seguinte:

- rode `npm ci` em `backend/` e em `frontend/`;
- para o e2e, rode `npx playwright install chromium` em `frontend/`;
- deixe o Postgres de pé com `docker compose up -d --wait postgres`.



| Comando | Onde | O que testa |
|---|---|---|
| `npm test` | `backend/` | Regras da Recarga e validação do ambiente, sem banco |
| `npm run test:integration` | `backend/` | A API inteira contra um Postgres real, incluindo 50 Recargas simultâneas, 400/401/404/413/429 e CORS |
| `npm test` | `frontend/` | Funções, hooks e componentes (jsdom + Testing Library) |
| `npm run test:e2e` | `frontend/` | O fluxo do Totem num navegador real, com API e Postgres (Playwright) |
| `npm run lint` / `npm run typecheck` | os dois | ESLint + Prettier / TypeScript estrito |

O CI ([ci.yml](.github/workflows/ci.yml)) roda em todo PR:

- lint, typecheck, testes e build dos dois pacotes;
- integração e e2e contra Postgres;
- build das imagens Docker;
- gitleaks (segredos) e Semgrep (análise estática);
- título do PR em conventional commits.

As actions são fixadas por SHA, e o Dependabot propõe atualizações com 7 dias de espera.

## Decisões

| ADR | Decisão |
|---|---|
| [0001](docs/adr/0001-acesso-a-dados.md) | Drizzle ORM para o acesso ao PostgreSQL |
| [0002](docs/adr/0002-autenticacao-do-totem.md) | BFF no Next + chave do Totem; a chave nunca vai para o navegador |
| [0003](https://github.com/Arthur6890/UFMG-Bachelor-Thesis/blob/feat/fase-6-deploy-aws/docs/adr/0003-hospedagem.md) | Hospedagem na AWS (na branch do deploy, abaixo) |

Padrões de código verificáveis num diff: [CODING_STANDARDS.md](CODING_STANDARDS.md).

## Segurança e dados pessoais

- [docs/seguranca.md](docs/seguranca.md): antes e depois por item do OWASP Top 10, com o commit de cada correção e comandos para conferir.
- [docs/dados-pessoais.md](docs/dados-pessoais.md): cada dado pessoal guardado e para que serve (LGPD, mínimo necessário).

## Deploy na AWS

A infraestrutura como código está pronta na branch [`feat/fase-6-deploy-aws`](https://github.com/Arthur6890/UFMG-Bachelor-Thesis/tree/feat/fase-6-deploy-aws), sem merge na `main`. Ela usa Terraform para criar:

- CloudFront com HTTPS;
- uma EC2 rodando o mesmo docker-compose;
- um security group que só aceita o CloudFront;
- acesso por SSM, sem SSH;
- segredos gerados pelo próprio Terraform.

O ADR e o README de `apply`/`destroy` estão na branch. Ela não fica no ar de forma permanente: o Free plan da AWS encerra a conta em 6 meses, então o ciclo previsto é subir, gravar e destruir.

## Estrutura do repositório

```
.
├── README.md, CONTEXT.md, CODING_STANDARDS.md, CLAUDE.md
├── docker-compose.yml          ← pilha completa (Postgres, migrate, API, Totem)
├── .github/                    ← CI, Dependabot, template de PR
├── docs/
│   ├── adr/                    ← decisões de arquitetura
│   ├── aprendizados/           ← o problema, a correção e o porquê de cada fase
│   ├── seguranca.md, dados-pessoais.md, plano-ai-first.md
│   └── monografia.pdf          ← relatório final (versão da tag monografia-original)
├── backend/                    ← API (Express + Drizzle + PostgreSQL)
└── frontend/                   ← Totem (Next.js) e BFF
```

## Limitações conhecidas

O projeto continua sendo um protótipo:

- **Sem pagamento:** a Recarga credita o valor sem cobrar nada (Pix e cartão estão fora do escopo).
- **Leitura NFC simulada:** o Número de série é digitado.
- **Sem Débito:** cobrar pelo uso da Carteirinha (a "versão de administrador") fica para outro trabalho.
- **Sem tempo de inatividade:** se o Usuário for embora no meio, os dados dele ficam na tela até alguém tocar em algo.
- **Sem prazo de retenção** para os registros da tabela `recharges` ([dados-pessoais.md](docs/dados-pessoais.md#pendências)).
