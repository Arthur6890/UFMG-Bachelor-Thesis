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
| Leitura da Carteirinha | Número de série digitado | NFC do celular: Web NFC no Chrome do Android, aviso à tela por SSE ([fase 8](docs/aprendizados/fase-8.md)) |
| Como rodar | Node, MongoDB e quatro passos manuais | `docker compose up --build` ([fase 5](docs/aprendizados/fase-5.md)) |
| Qualidade | Sem lint, `dist/` no git | Lint, tipos estritos, gitleaks no pre-commit e CI em todo PR ([fases 0](docs/aprendizados/fase-0.md) e [5](docs/aprendizados/fase-5.md)) |

## Arquitetura

```mermaid
flowchart LR
    phone["Celular Android<br/>(Leitor, /leitor)"]
    browser["Navegador<br/>(tela do Totem)"]
    subgraph next["frontend/ · Next.js 16"]
        pages["Telas<br/>/ → /dados → /recarga → /sucesso"]
        bff["BFF<br/>/api/users/... e /api/card-reads"]
    end
    api["backend/ · API Express 5"]
    db[("PostgreSQL 19<br/>users, recharges")]

    phone -- "POST /api/card-reads<br/>(cabo USB, adb reverse)" --> bff
    bff -. "leitura por SSE" .-> browser
    browser --> pages
    browser -- "fetch, sem chave" --> bff
    bff -- "Authorization: Bearer TOTEM_API_KEY" --> api
    api -- "Drizzle ORM" --> db
```

- **O navegador nunca chama a API.** Ele chama o BFF, as rotas de servidor do próprio Next. Só o servidor do Next conhece a chave do Totem, então ela não aparece no navegador ([ADR 0002](docs/adr/0002-autenticacao-do-totem.md)).
- **A Recarga é uma instrução só:** `UPDATE ... SET balance_cents = balance_cents + $1 ... RETURNING`. Recargas simultâneas não se perdem, e cada tentativa fica registrada na tabela `recharges`.
- **O celular é o Leitor.** Ele lê o UID do chaveiro NFC e manda para o servidor do Next, que repassa na hora para a tela inicial por SSE ([ADR 0004](docs/adr/0004-leitor-nfc.md)).
- **No Docker, a API não tem porta exposta.** Ela só existe na rede interna, onde só o Next fala com ela.

| Parte | Tecnologia | Documentação |
|---|---|---|
| Frontend | Next.js 16 (App Router, `standalone`), React 19, TypeScript, SCSS Modules | [frontend/README.md](frontend/README.md) |
| API | Node 26 LTS, Express 5, Zod 4, helmet, express-rate-limit | [backend/README.md](backend/README.md) |
| Banco | PostgreSQL 19 + Drizzle ORM, migrações versionadas | [backend/README.md](backend/README.md#banco-de-dados) |
| Testes | Vitest, Testing Library, Playwright | [Testes](#testes) |
| Infra | Docker multi-stage, docker-compose, GitHub Actions | [docker-compose.yml](docker-compose.yml), [ci.yml](.github/workflows/ci.yml) |

## Sessão de atendimento

1. **Início (`/`):** o Usuário aproxima a Carteirinha do Leitor (o celular). A tela recebe o Número de série por SSE e segue sozinha.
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

Abra http://localhost:3000. A tela mostra "pronto para leitura" e espera uma Carteirinha. Para usar o NFC do celular, siga [Leitor NFC com o celular](#leitor-nfc-com-o-celular). Sem celular, simule a leitura de um chaveiro pelo terminal:

```bash
curl -X POST http://localhost:3000/api/card-reads -H "Content-Type: application/json" -d '{"serialNumber":"fd:28:30:d5"}'
```

O compose sobe, nesta ordem: Postgres → `migrate` (migrações e seed, e termina) → API → Totem. Para parar, use `docker compose down`; para apagar também o banco, `docker compose down -v`.

> A `TOTEM_API_KEY` do `.env.example` é pública e serve só para rodar localmente. Em qualquer deploy, gere outra: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

Para desenvolver com recarga automática (`npm run dev`), suba só o banco com `docker compose up -d --wait postgres` e siga o README de cada pacote: [backend](backend/README.md#como-rodar) e [frontend](frontend/README.md#como-rodar).

## Leitor NFC com o celular

O celular Android faz o papel do leitor embutido no Totem. Ele precisa ter NFC e o Chrome. Os passos abaixo são para Windows.

1. Instale o `adb` (Android Platform Tools) no computador: `winget install Google.PlatformTools`. Depois, **abra um terminal novo**: o `adb` só entra no PATH dos terminais abertos depois da instalação (sem isso, aparece `adb: command not found`).
2. No celular, ative as **Opções do desenvolvedor** (toque 7 vezes em "Número da versão", nas informações do software), ligue a **Depuração USB** e deixe o **NFC** ligado.
3. Ligue o celular no computador pelo cabo e rode `adb devices`. Com a **tela do celular desbloqueada**, aparece o pedido "Permitir depuração USB?": marque "Sempre permitir deste computador" e toque em **Permitir**. O celular precisa aparecer como `device`. Se aparecer `unauthorized`, o pedido não foi aceito: desbloqueie a tela e procure o pedido. Se ele não aparecer, desplugue e plugue o cabo, ou rode `adb kill-server` e `adb devices` de novo.
4. Rode `adb reverse tcp:3000 tcp:3000`. Agora o `localhost:3000` do celular é o Totem. O Chrome só libera NFC em HTTPS ou em `localhost`, por isso o cabo.
5. No Chrome do celular, abra http://localhost:3000/leitor, toque em **iniciar leitura** e permita o NFC.
6. No computador, abra http://localhost:3000 e encoste um chaveiro no celular.

Se o cabo sair, rode o `adb reverse` de novo. Os chaveiros cadastrados pelo seed são estes (dados fictícios):

| Número de série (UID) | Usuário | Saldo inicial |
|---|---|---|
| `1d:e6:39:d5` | Ana Beatriz Souza | R$ 42,50 |
| `3d:ca:39:d5` | Bruno Carvalho Lima | R$ 18,90 |
| `fd:32:30:d4` | Carla Mendes Rocha | R$ 0,00 |
| `fd:28:30:d5` | Diego Ferreira Alves | R$ 120,75 |
| `7d:9b:30:d4` | Elisa Martins Costa | R$ 5,60 |

Para usar outros chaveiros ou cartões NFC de 13,56 MHz, leia o UID no app NFC Tools e troque em [seed.ts](backend/src/db/seed.ts). Cartões de 125 kHz (o tipo mais comum em portões) o celular não lê.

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
| `npm run test:e2e` | `frontend/` | O fluxo do Totem num navegador real, com API e Postgres (Playwright); o Leitor é simulado com o mesmo `POST` do celular |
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
| [0004](docs/adr/0004-leitor-nfc.md) | Celular como Leitor NFC (Web NFC por USB) e aviso à tela por SSE |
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
- **Rota de recarga sem autenticação própria:** só é segura porque o Totem fica em `127.0.0.1` (ver [seguranca.md](docs/seguranca.md)).
- **Leitor sem autenticação e UID clonável:** a rota de leitura só é segura porque o Totem fica em `127.0.0.1`, e o UID de um MIFARE Classic pode ser copiado. Um totem real usaria leitura autenticada ([ADR 0004](docs/adr/0004-leitor-nfc.md)).
- **Leitor só no Chrome do Android:** Web NFC não existe no iPhone nem no desktop.
- **Sem Débito:** cobrar pelo uso da Carteirinha (a "versão de administrador") fica para outro trabalho.
- **Sem tempo de inatividade:** se o Usuário for embora no meio, os dados dele ficam na tela até alguém tocar em algo.
- **Sem prazo de retenção** para os registros da tabela `recharges` ([dados-pessoais.md](docs/dados-pessoais.md#pendências)).
