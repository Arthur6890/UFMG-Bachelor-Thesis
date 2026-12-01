# ADR 0001: acesso a dados com Drizzle ORM

- **Status:** aceito
- **Data:** 2026-11-30
- **Decisão de:** Arthur

## Contexto

A versão da monografia guardava os Usuários no MongoDB com Mongoose. O Saldo era um `number` em reais (float), o Número de série não tinha índice único, e a Recarga lia o documento, somava no código e salvava (`findOne` + `save`). Com duas Recargas ao mesmo tempo, uma delas podia se perder.

A Fase 2 troca o banco pelo PostgreSQL com estas exigências: Saldo em centavos inteiros, restrições no próprio banco (`unique`, `check (balance_cents >= 0)`), migrações versionadas no repositório e Recarga atômica numa única instrução SQL. É preciso escolher como o código TypeScript conversa com o Postgres.

## Decisão

Usar **Drizzle ORM** (`drizzle-orm` + driver `pg`) e **drizzle-kit** para gerar as migrações.

- O schema é escrito em TypeScript (`backend/src/db/schema.ts`). Os tipos das linhas vêm do schema, sem interface escrita à mão.
- As migrações são arquivos `.sql` gerados pelo drizzle-kit e versionados em `backend/drizzle/`.
- A Recarga atômica fica explícita no código: `UPDATE users SET balance_cents = balance_cents + $1 WHERE serial_number = $2 RETURNING ...`, escrita com o query builder e parâmetros (nunca concatenação).

## Alternativas consideradas

- **Prisma.** É mais popular e tem uma API de alto nível (`increment`), mas o schema fica num arquivo `.prisma` separado e o SQL fica escondido. Para um projeto cujo objetivo é também aprender e mostrar SQL, isso pesa contra.
- **SQL puro com `pg`.** Não tem camada extra, mas os tipos das linhas teriam de ser escritos à mão e as migrações gerenciadas sem ferramenta.

## Consequências

- O SQL gerado e as migrações podem ser lidos e explicados numa entrevista.
- As restrições de integridade ficam no banco: mesmo um bug no código não grava Saldo negativo nem Número de série duplicado.
- `balance_cents` é `integer` (como pede o plano), então o Saldo tem teto de R$ 21.474.836,47. Uma Recarga que passaria disso é recusada pelo banco (erro 22003, coberto por teste), e o Saldo não é corrompido; a API responde 500 genérico. Com Recargas de no máximo R$ 500, chegar lá exige mais de 42 mil Recargas. Se o teto virar problema, a troca é para `bigint`.
- O Drizzle ainda está na série 0.x, então atualizações podem trazer mudanças incompatíveis. O Dependabot vai propor os bumps, e eles precisam passar pelos testes de integração.
- Os testes de integração rodam contra um Postgres real (docker-compose, banco `totem_test`), nunca contra um mock.
