# Backend: API do Sistema de Carregamento da Carteirinha da UFMG

API REST que consulta Usuários pelo Número de série da Carteirinha e faz Recargas de Saldo. Visão geral do projeto: [README da raiz](../README.md). Termos do domínio: [CONTEXT.md](../CONTEXT.md).

## Stack

- Node.js 26 + **Express 4**, TypeScript
- **PostgreSQL 19** via docker-compose, acessado com **Drizzle ORM** (decisão em [docs/adr/0001-acesso-a-dados.md](../docs/adr/0001-acesso-a-dados.md))
- **Zod** para validar as variáveis de ambiente
- **Vitest** para testes de unidade e de integração

## Como rodar

```bash
# 1. Na raiz do repositório: sobe o Postgres (porta 5433, só em 127.0.0.1)
cp .env.example .env
docker compose up -d --wait

# 2. Aqui em backend/
cp .env.example .env
npm install
npm run db:migrate   # cria as tabelas (migrações em drizzle/)
npm run db:seed      # insere o Usuário de exemplo (Número de série "1")
npm run dev          # API na porta 3001, recompila a cada mudança
```

Se faltar uma variável de ambiente ou ela for inválida, a API não sobe e diz qual corrigir.

| Variável | Para quê | Padrão |
|---|---|---|
| `DATABASE_URL` | Conexão com o Postgres (`postgres://...`) | obrigatória |
| `PORT` | Porta da API | `3001` |
| `MAX_RECHARGE_CENTS` | Limite de uma Recarga, em centavos | `50000` (R$ 500,00) |

## Testes

```bash
npm test                  # unidade: regras puras, sem banco
npm run test:integration  # integração: contra o banco totem_test do docker-compose
```

Os testes de integração rodam contra um Postgres de verdade, nunca contra um mock: só assim dá para provar as restrições do banco e a Recarga atômica. O banco `totem_test` é criado pelo docker-compose na primeira vez que ele sobe ([docker/postgres/init](../docker/postgres/init)) e é apagado a cada teste. O endereço é montado com o usuário, a senha e o nome do banco do `.env` da raiz ([vitest.config.ts](vitest.config.ts)).

## Estrutura

```
backend/
├── drizzle/                  ← migrações SQL versionadas (geradas por `npm run db:generate`)
├── src/
│   ├── server.ts             ← cria o app Express, CORS, registra rotas
│   ├── env.ts                ← variáveis de ambiente validadas com Zod
│   ├── recharge.ts           ← regras da Recarga: validação do valor, reais → centavos
│   ├── users.ts              ← consulta e Recarga atômica no banco
│   ├── db/
│   │   ├── schema.ts         ← tabela users (Drizzle)
│   │   ├── client.ts         ← pool de conexões
│   │   ├── migrate.ts        ← aplica as migrações (`npm run db:migrate`)
│   │   └── seed.ts           ← Usuário de exemplo (`npm run db:seed`)
│   └── routes/
│       └── user.routes.ts    ← rotas /user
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

Dinheiro é sempre inteiro em centavos: float acumula erro de arredondamento.

## Endpoints

As respostas de sucesso embrulham o Usuário em `{ "data": ... }`. O contrato muda na Fase 3 do [plano](../docs/plano-ai-first.md).

### `GET /user/:serialNumber`

| Status | Corpo |
|---|---|
| 200 | `{ "data": { "serialNumber", "name", "surname", "balanceCents", "profilePhotoUrl" } }` |
| 404 | `{ "message": "Usuário não encontrado" }` |
| 500 | `{ "message": "Erro ao buscar usuário" }` (detalhe só no log) |

### `POST /user/:serialNumber/:recharge`

Faz uma Recarga. `recharge` é o valor em reais, com vírgula ou ponto e até 2 casas (`25`, `25,50`, `0.29`). A soma acontece numa única instrução SQL (`balance_cents = balance_cents + $1`), então Recargas simultâneas não se perdem.

| Status | Corpo |
|---|---|
| 200 | `{ "data": <Usuário com o Saldo atualizado> }` |
| 400 | `{ "message": "Valor de recarga inválido" }` ou `{ "message": "Valor acima do limite de recarga" }` |
| 404 | `{ "message": "Usuário não encontrado" }` |
| 500 | `{ "message": "Erro ao realizar operação" }` (detalhe só no log) |

```bash
curl http://127.0.0.1:3001/user/1
curl -X POST http://127.0.0.1:3001/user/1/25,50
```

## Limitações conhecidas

Ainda sem autenticação, rate limit, cabeçalhos de segurança e CORS restrito: tudo isso é a Fase 3 do plano.
