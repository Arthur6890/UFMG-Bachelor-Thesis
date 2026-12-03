# Backend: API do Sistema de Carregamento da Carteirinha da UFMG

API REST que consulta Usuários pelo Número de série da Carteirinha e faz Recargas de Saldo. Visão geral do projeto: [README da raiz](../README.md). Termos do domínio: [CONTEXT.md](../CONTEXT.md).

## Stack

- Node.js 26 + **Express 5**, TypeScript
- **helmet**, **express-rate-limit** e CORS restrito (detalhes em [docs/seguranca.md](../docs/seguranca.md))
- **PostgreSQL 19** via docker-compose, acessado com **Drizzle ORM** (decisão em [docs/adr/0001-acesso-a-dados.md](../docs/adr/0001-acesso-a-dados.md))
- **Zod** para validar as variáveis de ambiente, os parâmetros e o corpo das requisições
- **Vitest** + **supertest** para testes de unidade e de integração

## Como rodar

```bash
# 1. Na raiz do repositório: sobe só o Postgres (porta 5433, só em 127.0.0.1)
cp .env.example .env
docker compose up -d --wait postgres

# 2. Aqui em backend/ (troque TOTEM_API_KEY por uma chave aleatória, a mesma do frontend/.env)
cp .env.example .env
npm install
npm run db:migrate   # cria as tabelas (migrações em drizzle/)
npm run db:seed      # insere os 5 Usuários dos chaveiros NFC (ver README da raiz)
npm run dev          # API na porta 3001, recompila a cada mudança
```

Se faltar uma variável de ambiente ou ela for inválida, a API não sobe e diz qual corrigir.

| Variável | Para quê | Padrão |
|---|---|---|
| `DATABASE_URL` | Conexão com o Postgres (`postgres://...`) | obrigatória |
| `TOTEM_API_KEY` | Chave do Totem, mínimo 32 caracteres; a mesma do `frontend/.env` ([ADR 0002](../docs/adr/0002-autenticacao-do-totem.md)) | obrigatória |
| `ALLOWED_ORIGIN` | Origem do frontend liberada no CORS (nunca `*`) | obrigatória |
| `PORT` | Porta da API | `3001` |
| `MAX_RECHARGE_CENTS` | Limite de uma Recarga, em centavos | `50000` (R$ 500,00) |
| `RATE_LIMIT_PER_MINUTE` | Requisições por minuto aceitas da chave do Totem | `60` |

Para gerar uma chave: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Testes

```bash
npm test                  # unidade: regras puras, sem banco
npm run test:integration  # integração: API e banco, contra o Postgres do docker-compose
```

Os testes de integração rodam contra um Postgres de verdade, nunca contra um mock: só assim dá para provar as restrições do banco, a Recarga atômica e a auditoria. O banco `totem_test` é criado pelo docker-compose na primeira vez que ele sobe ([docker/postgres/init](../docker/postgres/init)) e é apagado a cada teste. O endereço é montado com o usuário, a senha e o nome do banco do `.env` da raiz ([vitest.config.ts](vitest.config.ts)).

## Estrutura

```
backend/
├── drizzle/                  ← migrações SQL versionadas (geradas por `npm run db:generate`)
├── src/
│   ├── server.ts             ← sobe o app na porta configurada
│   ├── app.ts                ← helmet, CORS, chave do Totem, rate limit, rotas e tratador de erro
│   ├── env.ts                ← variáveis de ambiente validadas com Zod
│   ├── recharge.ts           ← regra da Recarga: validação do valor
│   ├── users.ts              ← consulta, Recarga atômica e auditoria no banco
│   ├── db/
│   │   ├── schema.ts         ← tabelas users e recharges (Drizzle)
│   │   ├── client.ts         ← pool de conexões
│   │   ├── migrate.ts        ← aplica as migrações (`npm run db:migrate`)
│   │   └── seed.ts           ← Usuários dos chaveiros NFC (`npm run db:seed`)
│   └── routes/
│       └── users.routes.ts   ← rotas /users
└── vitest.config.ts          ← projetos `unit` e `integration`
```

## Banco de dados

Tabela `users`:

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | chave primária, gerada pelo banco |
| `serial_number` | `text` | Número de série da Carteirinha; obrigatório e **único** |
| `name`, `surname` | `text` | obrigatórios |
| `balance_cents` | `integer` | Saldo em **centavos**; padrão 0; `check (balance_cents >= 0)` |
| `profile_photo_url` | `text` | opcional; sem foto, o Totem mostra as iniciais |
| `created_at`, `updated_at` | `timestamptz` | preenchidos automaticamente |

Tabela `recharges` (auditoria de toda tentativa de Recarga):

| Coluna | Tipo | Regra |
|---|---|---|
| `id` | `uuid` | chave primária |
| `serial_number` | `text` | Número de série da tentativa (sem chave estrangeira: tentativas com serial inexistente também entram) |
| `amount_cents` | `integer` | valor pedido; nulo quando não cabe num inteiro (texto, fração, valor gigante) |
| `result` | enum `recharge_result` | `success`, `invalid_amount`, `above_limit` ou `user_not_found` |
| `created_at` | `timestamptz` | instante da tentativa |

Dinheiro é sempre inteiro em centavos: float acumula erro de arredondamento. Os dados pessoais guardados e a finalidade de cada um estão em [docs/dados-pessoais.md](../docs/dados-pessoais.md).

## Endpoints

Toda requisição precisa de `Authorization: Bearer <TOTEM_API_KEY>`. Quem chama a API é o servidor do Next (BFF); o navegador nunca fala com ela direto.

Respostas de sucesso trazem `{ "data": ... }`. Respostas de erro trazem `{ "message": ... }` e, nos 400 de validação, também `"errors": [{ "path", "message" }]`. Nenhum erro devolve stack, SQL ou texto de exceção.

Respostas comuns a todos os endpoints:

| Status | Quando |
|---|---|
| 401 | Sem chave ou com chave errada: `{ "message": "Não autorizado" }` |
| 413 | Corpo maior que 1 KB |
| 429 | Mais de `RATE_LIMIT_PER_MINUTE` requisições no minuto |
| 500 | Erro inesperado: `{ "message": "Erro interno. Tente de novo." }` (detalhe só no log) |

### `GET /users/:serialNumber`

| Status | Corpo |
|---|---|
| 200 | `{ "data": { "serialNumber", "name", "surname", "balanceCents", "profilePhotoUrl" } }` |
| 400 | Número de série inválido (vazio ou com mais de 64 caracteres) |
| 404 | `{ "message": "Usuário não encontrado" }` |

### `POST /users/:serialNumber/recharges`

Corpo: `{ "amountCents": 2550 }` (centavos inteiros, de 1 até `MAX_RECHARGE_CENTS`). A soma acontece numa única instrução SQL (`balance_cents = balance_cents + $1`), então Recargas simultâneas não se perdem. Toda tentativa entra na tabela `recharges`.

| Status | Corpo |
|---|---|
| 201 | `{ "data": <Usuário com o Saldo atualizado> }` |
| 400 | `{ "message": "Valor de recarga inválido" }` ou `{ "message": "Valor acima do limite de recarga" }`, sempre com `errors` |
| 404 | `{ "message": "Usuário não encontrado" }` |

```bash
curl -H "Authorization: Bearer $TOTEM_API_KEY" http://127.0.0.1:3001/users/fd:28:30:d5
curl -X POST -H "Authorization: Bearer $TOTEM_API_KEY" -H "Content-Type: application/json" \
  -d '{"amountCents":2550}' http://127.0.0.1:3001/users/fd:28:30:d5/recharges
```
