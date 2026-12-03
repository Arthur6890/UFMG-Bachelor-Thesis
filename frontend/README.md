# Frontend: interface do totem de recarga

Interface do **Totem** em que o Usuário consulta o Saldo e faz a Recarga da Carteirinha da UFMG. O design das 4 telas foi feito no Figma. Visão geral do projeto: [README da raiz](../README.md). Termos do domínio: [CONTEXT.md](../CONTEXT.md).

## Stack

- **Next.js 16** (App Router), **React 19**, **TypeScript 5**
- **SCSS Modules** (`sass`)
- Fonte Inter via `next/font/google`
- ESLint 9 (`eslint-config-next`) + Prettier
- **Vitest** + Testing Library (jsdom) para unidade, **Playwright** para o fluxo no navegador

## Como rodar

O [backend](../backend/README.md) precisa estar rodando (porta 3001 por padrão).

```bash
cp .env.example .env   # API_URL e TOTEM_API_KEY (a mesma chave do backend/.env)
npm install
npm run dev            # http://localhost:3000
npm test               # unidade (Vitest)
npm run test:e2e       # fluxo crítico no navegador (Playwright)
npm run lint
npm run typecheck
npm run build
```

### Teste e2e (Playwright)

`npm run test:e2e` sobe sozinho a API (porta 3101) e o Next em build de produção, o mesmo servidor standalone da imagem Docker (porta 3100), apontando para o banco `totem_test` do docker-compose. Antes, roda a migração e o seed. As portas não conflitam com o seu `npm run dev`. Só precisa do Postgres no ar (`docker compose up -d --wait postgres` na raiz).

Não rode o e2e **ao mesmo tempo** que:

- o `npm run dev` do backend, porque o e2e recompila `backend/dist`, a mesma pasta que o dev usa;
- os testes de integração do backend, porque os dois usam o banco `totem_test` e os de integração o esvaziam ao terminar. Na primeira vez, instale o navegador com `npx playwright install chromium` (cerca de 150 MB).

Os cenários ficam em [e2e/totem.spec.ts](e2e/totem.spec.ts) e rodam numa janela de 1280×720:

- **Fluxo crítico:** `/` → `/dados` → `/recarga` → `/sucesso` → finalizar, conferindo que o Saldo subiu exatamente o valor recarregado e que a sessão ficou vazia.
- **Número de série inexistente:** mostra "Usuário não encontrado" e volta ao início.
- **Valor acima do limite:** a mensagem aparece e a tela continua em `/recarga`.

## BFF: o navegador nunca chama a API

As telas chamam rotas do próprio Next em `/api/...`. Essas route handlers rodam **no servidor**, leem `API_URL` e `TOTEM_API_KEY` do `.env` e chamam a API com `Authorization: Bearer <chave>`. As duas variáveis não têm o prefixo `NEXT_PUBLIC_`, então nunca vão para o navegador ([ADR 0002](../docs/adr/0002-autenticacao-do-totem.md)).

| Rota do BFF | Chama na API |
|---|---|
| `GET /api/users/:serialNumber` | `GET /users/:serialNumber` |
| `POST /api/users/:serialNumber/recharges` | `POST /users/:serialNumber/recharges` |

O BFF repassa o status e o corpo da API. Se a API estiver fora do ar, responde 502 `{ "message": "Serviço indisponível. Tente de novo." }`. Se o servidor estiver sem as variáveis configuradas, responde 500 genérico. O código fica em [src/server/api-proxy.ts](src/server/api-proxy.ts) e [src/app/api](src/app/api).

## Telas e fluxo

| Rota | Arquivo | O que faz |
|---|---|---|
| `/` | [src/app/page.tsx](src/app/page.tsx) | Tela inicial. Mostra a instrução "aproxime sua carteirinha do sensor" e simula a leitura NFC: um campo recebe o Número de série, e **Buscar** (ou Enter) guarda o número no `sessionStorage` e vai para `/dados`. |
| `/dados` | [src/app/dados/page.tsx](src/app/dados/page.tsx) | Busca o Usuário pelo BFF. Enquanto busca, mostra "Carregando seus dados...". Se der erro, mostra a mensagem com **tentar de novo** (erro temporário: 429, 5xx, rede) e **voltar ao início**. Se der certo, mostra saudação, nome, foto (ou iniciais) e Saldo, e o botão **fazer recarga**. Sem Número de série na sessão, volta para `/`. |
| `/recarga` | [src/app/recarga/page.tsx](src/app/recarga/page.tsx) | Campo para o valor em reais (`25`, `25,50` ou `25.50`). **confirmar** converte para centavos e chama `POST /api/users/:serialNumber/recharges`. O botão trava durante o envio (um clique duplo não faz duas Recargas). Se a API recusar o valor (400), mostra a mensagem para o Usuário corrigir; nos outros erros, oferece **tentar de novo**. |
| `/sucesso` | [src/app/sucesso/page.tsx](src/app/sucesso/page.tsx) | "Recarga Finalizada!" com o valor recarregado. **finalizar** limpa o `localStorage` e o `sessionStorage` e volta para `/`, encerrando a Sessão de atendimento. |

### Estado entre telas

Não há gerenciador de estado global. As telas trocam dados pelo navegador:

| Onde | Chave | Escrita em | Lida por | Conteúdo |
|---|---|---|---|---|
| `sessionStorage` | `serialNumber` | `/` | `useUserLookup` (`/dados`) | Número de série lido pelo Leitor. Fica fora da URL por ser dado pessoal |
| `localStorage` | `userData` | `/dados` | `useUserData` (`/recarga`) | `{ data: { serialNumber, name, surname, balanceCents, profilePhotoUrl } }` |
| `localStorage` | `userRecharge` | `/recarga` | `useUserRecharge` (`/sucesso`) | Valor em reais, com ponto decimal, como string JSON |

Dinheiro chega da API em centavos inteiros (`balanceCents`) e só vira reais na exibição, em `formatBalanceValue`.

## Estrutura

```
frontend/
├── public/images/            ← logo, artes da tela inicial, GIFs (pensando, check), logo UFMG
├── e2e/totem.spec.ts         ← testes do fluxo no navegador (Playwright)
├── src/
│   ├── app/                  ← rotas (App Router) e layout raiz
│   │   ├── page.tsx          ← /
│   │   ├── dados/ recarga/ sucesso/
│   │   ├── api/users/...     ← BFF (route handlers, rodam no servidor)
│   │   ├── api/card-reads/   ← recebe a leitura do Leitor (POST) e avisa a tela (events, SSE)
│   │   ├── leitor/page.tsx   ← página do Leitor, aberta no celular (Web NFC)
│   │   └── utils/
│   │       ├── api-error.ts             ← mensagem de erro do BFF e de falha de rede
│   │       ├── capitalize-string.ts     ← primeira letra maiúscula
│   │       ├── card-read.ts             ← validação (Zod) do Número de série lido
│   │       ├── fetch-user.ts            ← busca o Usuário e diz se vale tentar de novo
│   │       ├── format-balance-value.ts  ← centavos → "R$ 0,00" (pt-BR)
│   │       ├── get-initials.ts          ← iniciais no lugar da foto
│   │       ├── send-card-read.ts        ← o Leitor envia a leitura ao Totem
│   │       ├── reais-to-cents.ts        ← "25,50" → 2550; NaN se o formato for inválido
│   │       └── submit-recharge.ts       ← envia a Recarga e diz se vale tentar de novo
│   ├── server/api-proxy.ts   ← chamada à API com a chave do Totem (só no servidor)
│   ├── server/card-reads.ts  ← telas que esperam leitura (em memória, um processo)
│   ├── components/           ← button, error-message, greetings, spacer
│   ├── hooks/                ← use-card-reader (SSE na tela inicial), use-user-lookup (busca em /dados), use-user-data, use-user-recharge
│   ├── interface/user.ts     ← tipo User
│   └── styles/               ← SCSS Modules de cada tela
├── playwright.config.ts
└── vitest.config.mts
```

A saudação de [Greetings](src/components/greetings/index.tsx) segue estas faixas: 6h–11h59 "Bom dia", 12h–17h59 "Boa tarde", e o resto do dia "Boa noite".

## Limitações conhecidas

- **Leitor NFC é um celular** com Chrome no Android, ligado por USB (passo a passo no [README da raiz](../README.md#leitor-nfc-com-o-celular)).
- **Layout com tamanhos fixos em px**, pensado para a tela do Totem. Em telas baixas, a tela inicial rola.
- **Sem tempo de inatividade:** se o Usuário for embora no meio, os dados dele ficam na tela até alguém tocar em algo. Voltar ao início (por qualquer caminho) apaga a sessão.
