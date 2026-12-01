# Frontend: interface do totem de recarga

Interface do **Totem** em que o Usuário consulta o Saldo e faz a Recarga da Carteirinha da UFMG. O design das 4 telas foi feito no Figma. Visão geral do projeto: [README da raiz](../README.md). Termos do domínio: [CONTEXT.md](../CONTEXT.md).

## Stack

- **Next.js 16** (App Router), **React 19**, **TypeScript 5**
- **SCSS Modules** (`sass`)
- Fonte Inter via `next/font/google`
- ESLint 9 (`eslint-config-next`) + Prettier
- **Vitest** + Testing Library (jsdom)

## Como rodar

O [backend](../backend/README.md) precisa estar rodando (porta 3001 por padrão).

```bash
cp .env.example .env   # API_URL e TOTEM_API_KEY (a mesma chave do backend/.env)
npm install
npm run dev            # http://localhost:3000
npm test
npm run lint
npm run typecheck
npm run build
```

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
| `/` | [src/app/page.tsx](src/app/page.tsx) | Tela inicial. Simula a leitura NFC: um campo recebe o Número de série e o botão **Buscar** chama `GET /api/users/:serialNumber`, salva a resposta no `localStorage` (`userData`) e vai para `/dados`. |
| `/dados` | [src/app/dados/page.tsx](src/app/dados/page.tsx) | Saudação conforme o horário, nome, foto de perfil (ou as iniciais, se não houver foto) e Saldo em BRL. Botão **fazer recarga** leva para `/recarga`. |
| `/recarga` | [src/app/recarga/page.tsx](src/app/recarga/page.tsx) | Campo para o valor em reais (`25`, `25,50` ou `25.50`). **confirmar** converte para centavos e chama `POST /api/users/:serialNumber/recharges`. Se a API recusar, mostra a mensagem e fica na tela; se aceitar, vai para `/sucesso`. |
| `/sucesso` | [src/app/sucesso/page.tsx](src/app/sucesso/page.tsx) | "Recarga Finalizada!" com o valor recarregado. **finalizar** limpa todo o `localStorage` e volta para `/`, encerrando a Sessão de atendimento. |

### Estado entre telas

Não há gerenciador de estado global. As telas trocam dados pelo `localStorage`:

| Chave | Escrita em | Lida por | Conteúdo |
|---|---|---|---|
| `userData` | `/` | `useUserData` (`/dados`, `/recarga`) | Resposta de `GET /api/users/:serialNumber`: `{ data: { serialNumber, name, surname, balanceCents, profilePhotoUrl } }` |
| `userRecharge` | `/recarga` | `useUserRecharge` (`/sucesso`) | Valor em reais, com ponto decimal, como string JSON |

Dinheiro chega da API em centavos inteiros (`balanceCents`) e só vira reais na exibição, em `formatBalanceValue`.

## Estrutura

```
frontend/
├── public/images/            ← logo, artes da tela inicial, GIFs (pensando, check), logo UFMG
├── src/
│   ├── app/                  ← rotas (App Router) e layout raiz
│   │   ├── page.tsx          ← /
│   │   ├── dados/ recarga/ sucesso/
│   │   ├── api/users/...     ← BFF (route handlers, rodam no servidor)
│   │   └── utils/
│   │       ├── capitalize-string.ts     ← primeira letra maiúscula
│   │       ├── format-balance-value.ts  ← centavos → "R$ 0,00" (pt-BR)
│   │       ├── get-initials.ts          ← iniciais no lugar da foto
│   │       ├── reais-to-cents.ts        ← "25,50" → 2550; NaN se o formato for inválido
│   │       └── submit-recharge.ts       ← envia a Recarga ao BFF e devolve ok ou a mensagem de erro
│   ├── server/api-proxy.ts   ← chamada à API com a chave do Totem (só no servidor)
│   ├── components/           ← button, greetings, spacer
│   ├── hooks/                ← use-user-data, use-user-recharge (leem o localStorage)
│   ├── interface/user.ts     ← tipo User
│   ├── mock/user.ts          ← Usuário de exemplo (o mesmo do seed do backend)
│   └── styles/               ← SCSS Modules de cada tela
└── vitest.config.mts
```

A saudação de [Greetings](src/components/greetings/index.tsx) segue estas faixas: 6h–11h59 "Bom dia", 12h–17h59 "Boa tarde", e o resto do dia "Boa noite".

## Limitações conhecidas

Ficam para a Fase 4 do [plano](../docs/plano-ai-first.md):

- **Número de série inexistente:** a tela inicial salva a resposta 404 e vai para `/dados` assim mesmo, e a tela quebra.
- **Erros só na `/recarga`, sem estilo:** falta tratar 404, 429 e falha de rede com mensagens e um botão de tentar de novo.
- **Layout:** em telas com 720 px de altura, a logo da UFMG cobre o botão **finalizar**.
- Sobras do `create-next-app`: título "Create Next App", `<html lang="en">`, `src/app/page.module.css`, `src/styles/globals.css` e SVGs em `public/`.
- **Leitura NFC simulada** por campo de texto.
