# Padrões de código

Cada regra pode ser conferida num diff. Um PR que quebra uma regra não entra.

## TypeScript

1. `strict: true` no `tsconfig.json`, sem desligar nenhuma das flags que ele liga (ex.: `noImplicitAny: false` é proibido).
2. `any` é proibido, explícito ou implícito. Para dado de origem desconhecida, use `unknown` e valide com Zod.
3. Toda entrada externa (corpo, parâmetros, query, variáveis de ambiente) é validada por um schema Zod. O tipo vem de `z.infer<typeof schema>`, não de uma interface escrita à mão.

## Estilo

4. `npm run lint` e `npm run typecheck` passam sem erro nos dois pacotes.
5. Nomes de arquivo em `kebab-case` (ex.: `format-balance-value.ts`, `use-user-data.tsx`).
6. Código (variáveis, funções, tipos, tabelas, arquivos) em inglês. Comentários, docs, commits e PRs em português.
7. Comentários explicam o porquê, não o quê.
8. Sem `console.log` de depuração e sem código comentado. Logs de verdade usam `console.info`, `console.warn` ou `console.error` (o ESLint bloqueia `console.log`).

## Arquitetura

9. Regra de negócio fica em funções próprias, fora de componentes React e de handlers de rota. Componentes e rotas só chamam essas funções.
10. Testes ficam ao lado do código: `<arquivo>.test.ts`.
11. SQL só por parâmetros do ORM. Nunca concatene valor em string SQL.
12. Erro devolvido ao usuário não contém stack, SQL, caminho de arquivo nem a mensagem da exceção. O detalhe vai para o log do servidor.
13. Dinheiro em centavos inteiros. Nunca float.

## Fluxo

14. Toda mudança entra por PR a partir de uma branch `feat/<slug>`, `fix/<slug>` ou `chore/<slug>`. Nada de push direto na `main`.
15. Título do PR e commits em conventional commits: prefixo em inglês, texto em português (ex.: `chore: remove dist do git`).
16. Merge por squash, feito por um humano, com o CI verde.
17. Segredos ficam no `.env` (ignorado pelo git). Toda variável nova entra no `.env.example` com valor fictício.
