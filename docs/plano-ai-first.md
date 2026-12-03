# Plano de atualização: totem de recarga UFMG (monografia)

Documento para o Claude seguir neste repositório. Salve em `docs/plano-ai-first.md` e, no `CLAUDE.md` da raiz, acrescente a linha: `Plano de atualização: @docs/plano-ai-first.md`.

Objetivo: levar o projeto da monografia (Next.js + Express + MongoDB, sem testes) a um estado profissional: PostgreSQL, API segura, testes, Docker, CI e deploy na AWS Free Plan. O Arthur usa o resultado como portfólio e como assunto de posts (antes/depois), então cada fase termina com evidência que ele pode mostrar.

## Regras de trabalho

Padrões inspirados no plugin forge-playbook, sem a cerimônia de cliente (sem `.forge`, sem GitHub Project, sem `/to-spec`, sem `/to-tickets`). O plugin não está instalado e seus templates não estão disponíveis: escreva cada arquivo abaixo do zero, com o conteúdo descrito aqui. Nada é copiado de repositório de terceiros.

- **Uma fase = uma branch = um PR.** Branches `feat/<slug>`, `fix/<slug>`, `chore/<slug>`. Commits em conventional commits (prefixo em inglês, texto em português).
- **Idiomas.** Código (variáveis, funções, tabelas, arquivos) em inglês. Commits, PRs, comentários e docs em português. Termos de domínio seguem `CONTEXT.md` (Usuário, Carteirinha, Número de série, Saldo, Recarga, Totem, Sessão de atendimento).
- **TDD.** Teste (Vitest) escrito e visto falhando antes do código. Todo bug corrigido ganha um teste que o reproduz. Playwright só para o fluxo crítico (fase 5).
- **Zod** em toda entrada externa: corpo, parâmetros, query, variáveis de ambiente. O tipo vem de `z.infer`.
- **Segredos** em `.env` (ignorado pelo git); toda variável nova entra no `.env.example` com valor fictício.
- **Antes de abrir PR:** rode `/security-review` e a skill `code-review`; resolva o que for grave; liste o resto na seção "Pendências e riscos" do PR.
- **Portões humanos** (pare e avise o Arthur): merge de PR (só dele, com CI verde); qualquer ação na conta AWS; `git push` de tags; escolha entre alternativas marcadas "decisão do Arthur".
- **Nunca:** push na `main`, push forçado, `reset --hard`, `clean -f`, `branch -D`, `gh pr merge`.
- **Ponto de aprendizado.** Ao fim de cada fase, escreva em `docs/aprendizados/<fase>.md` (máx. 15 linhas): o problema, a correção, o porquê, e uma frase que o Arthur possa usar num post. O Arthur precisa conseguir explicar cada mudança numa entrevista; se uma mudança for difícil de explicar, explique-a a ele antes de abrir o PR.

## Estado de partida (confirmado no código)

- `backend/`: Express 4 + Mongoose 7. `db.ts` com `mongodb://127.0.0.1/Monografia` fixo. `dist/` versionado.
- Rotas: `GET /user/:serialNumber`; `POST /user/:serialNumber/:recharge` (valor na URL, `parseFloat`, `findOne` + `save` não atômico, erro 500 devolve texto com o erro interno).
- `balance` é `number` (float). `serialNumber` sem índice único. Sem validação, sem autenticação, sem testes. `app.use(cors())` dentro de middleware por requisição.
- `frontend/`: Next 14.0.1, rotas `/`, `/dados`, `/recarga`, `/sucesso`; URL da API fixa (`http://127.0.0.1:3001`); estado em `localStorage`; 404 não tratado; `<html lang="en">`; metadata "Create Next App"; restos do create-next-app.
- `backend` tem `package-lock.json` e `yarn.lock`; `frontend` tem `yarn.lock`.

## Fases

Cada fase só termina quando todos os itens de "Pronto quando" são verdadeiros e conferidos por comando, não por leitura.

### Fase 0: fundação

1. Crie a tag local `monografia-original` no commit atual (o Arthur faz o push da tag). Ela preserva a versão que corresponde ao PDF.
2. Gerenciador único: npm. Remova `yarn.lock` e `package-lock.json` duplicados e gere um lockfile por pacote.
3. Remova `backend/dist/` do git e acrescente-o ao `.gitignore`, junto com `.env`, `node_modules`, `.next`.
4. Crie `CLAUDE.md` (comandos `dev`, `lint`, `typecheck`, `test` de cada pacote, mais as particularidades que o código não revela: dinheiro em centavos, vocabulário em `CONTEXT.md`) e `CODING_STANDARDS.md`, cada regra verificável num diff: `strict: true`; `any` proibido, `unknown` + Zod; entrada externa validada por Zod com tipo vindo de `z.infer`; ESLint e Prettier sem erro; arquivos em `kebab-case`; código em inglês; comentários explicam o porquê; sem `console.log` de depuração nem código comentado; regra de negócio fora de componentes e rotas; testes ao lado do código (`<arquivo>.test.ts`); SQL só por parâmetros do ORM; erro ao usuário sem stack, SQL ou caminho; PR por branch `feat/`/`fix/`/`chore/`, título em conventional commits, merge por squash feito por humano com CI verde.
5. Crie `.github/pull_request_template.md` (seções: O que muda, `Closes #`, Como testar, Checklist de pronto [testes dos critérios, CI verde, `/security-review` e `code-review`, `.env.example` atualizado], Pendências e riscos) e `.github/dependabot.yml` (npm semanal para `/backend` e `/frontend`, github-actions mensal, prefixo `chore`).
6. Husky + gitleaks no pre-commit (`gitleaks protect --staged`). ESLint + Prettier + `typecheck` nos dois pacotes.

Pronto quando: `npm run lint && npm run typecheck` passam nos dois pacotes; `git ls-files | grep -E 'dist/|yarn.lock'` não retorna nada; um commit com uma chave AWS fictícia é bloqueado pelo hook.

### Fase 1: rede de segurança de testes

1. Extraia a regra de recarga para uma função pura (`applyRecharge(balanceCents, amountCents)`), fora da rota.
2. Escreva os testes da regra: valor positivo soma; zero, negativo, `NaN`, não inteiro e acima do limite (`MAX_RECHARGE_CENTS`, padrão 50000) são rejeitados.
3. Configure Vitest no backend e no frontend. No frontend, teste `capitalizeString`, `formatBalanceValue` e os hooks `useUserData`/`useUserRecharge`.

Pronto quando: `npm test` roda nos dois pacotes e cobre cada regra acima; cada teste foi visto falhando antes da implementação (registre no PR a saída do vermelho).

### Fase 2: MongoDB → PostgreSQL

Decisão do Arthur: ORM/query builder. Recomendação: **Drizzle** (SQL explícito, tipos fortes, boa para ele aprender SQL). Alternativa: Prisma. Apresente as duas em 5 linhas, espere a escolha e registre em `docs/adr/0001-acesso-a-dados.md` (formato: contexto, decisão, alternativas, consequências).

1. Tabela `users`: `id uuid` PK, `serial_number text not null unique`, `name`, `surname`, `balance_cents integer not null default 0 check (balance_cents >= 0)`, `profile_photo_url text null`, `created_at`, `updated_at`. Migração versionada no repositório.
2. Dinheiro em centavos inteiros. A API expõe `balanceCents`; o frontend converte em `formatBalanceValue`.
3. Recarga atômica numa instrução: `UPDATE users SET balance_cents = balance_cents + $1 WHERE serial_number = $2 RETURNING ...`. Um teste de integração dispara 50 recargas concorrentes de 100 centavos e confere saldo final = inicial + 5000.
4. Conexão por `DATABASE_URL` validada com Zod na inicialização; o processo encerra com mensagem clara se faltar.
5. Script de seed com os usuários de `frontend/src/mock/user.ts`. Não há dados de produção a migrar. Fotos: o bucket S3 `tcc-ufmg` provavelmente não existe mais; use `profile_photo_url` nulo e iniciais no frontend.
6. Remova Mongoose, `@types/mongoose` e qualquer referência a "MonografiaII"/Mongo.

Pronto quando: `grep -ri mongo backend frontend --exclude-dir=node_modules` não retorna nada; testes de integração passam contra um Postgres real (container, nunca mock); o teste de concorrência passa; tentar inserir `serial_number` duplicado e saldo negativo falha no banco.

### Fase 3: API segura

1. Contrato novo: `GET /users/:serialNumber` e `POST /users/:serialNumber/recharges` com corpo `{ "amountCents": 1000 }`. Respostas: 200/201, 400 (validação, com lista de erros), 404, 429. Nenhuma mensagem de erro expõe stack, SQL ou texto da exceção; logue o detalhe no servidor.
2. `helmet`, `express-rate-limit`, CORS configurado uma vez com `ALLOWED_ORIGIN` por ambiente (sem `*`), limite de tamanho do corpo.
3. Autenticação. Decisão do Arthur: o totem é um quiosque sem login de usuário. Recomendação: chave de API do totem (`TOTEM_API_KEY`) guardada no servidor do Next (route handlers/BFF), de modo que o navegador nunca a veja. Chave no JavaScript do navegador seria pública e não protege nada; explique isso ao Arthur e registre a escolha em `docs/adr/0002-autenticacao-do-totem.md`.
4. Log de auditoria de cada recarga (serial, valor, instante, resultado) em tabela `recharges`, sem dados pessoais além do serial.
5. `docs/dados-pessoais.md`: liste cada dado pessoal guardado (nome, sobrenome, foto, número de série) e a finalidade (LGPD: mínimo necessário).
6. `docs/seguranca.md`: tabela antes/depois por item do OWASP Top 10 que se aplica (A01 controle de acesso, A03 injeção, A04 design inseguro, A05 configuração, A06 componentes vulneráveis, A09 logs), com o commit que corrigiu.

Pronto quando: testes cobrem 400/404/429 e o acesso sem chave; `curl` com valor negativo, texto e `1e9` retorna 400; uma resposta de erro forçada (derrube o banco) não contém texto interno; `npm audit --omit=dev` sem vulnerabilidade alta ou crítica.

### Fase 4: frontend

1. URL da API por variável de ambiente (lado servidor, via BFF da fase 3); `.env.example` atualizado.
2. Trate 404, 400, 429 e falha de rede com mensagens em português e botão de tentar de novo, em `/dados` e `/recarga`.
3. `lang="pt-BR"`, metadata do totem, remoção dos restos do create-next-app.
4. Atualize Next para a última versão 14.2.x corrigida (ou 15, se o Arthur preferir; é uma decisão dele); rode `npm audit`.
5. Teste do fluxo crítico com Playwright: `/` → `/dados` → `/recarga` → `/sucesso`, contra API e Postgres de teste, e um cenário de serial inexistente.

Pronto quando: o e2e passa localmente e no CI; `npm run build` no frontend passa sem aviso de tipo; `npm audit --omit=dev` limpo de alta/crítica.

### Fase 5: Docker e CI

1. `Dockerfile` por pacote (multi-stage, usuário não root) e `docker-compose.yml` com `postgres`, `backend`, `frontend`, healthchecks e volume. Rode migração e seed por comando documentado.
2. `.github/workflows/ci.yml` com jobs por pacote (lint, typecheck, test), serviço Postgres para os testes de integração, job de e2e, gitleaks, Semgrep, título do PR em conventional commits. Dependabot já criado na fase 0.

Pronto quando: de um clone limpo, `cp .env.example .env && docker compose up --build` deixa o fluxo completo funcionando; o CI fica verde num PR real.

### Fase 6: deploy na AWS Free Plan

Tudo que toca a conta AWS é portão humano. O Claude prepara arquivos e comandos; o Arthur executa.

1. Antes de qualquer recurso: o Arthur confirma que a conta é nova, cria um orçamento (Budgets) com alerta e escolhe o Free Plan. Verifique as regras vigentes em docs.aws.amazon.com e anote no ADR (créditos, 6 meses de duração, fechamento da conta no fim, serviços elegíveis).
2. Decisão do Arthur, registrada em `docs/adr/0003-hospedagem.md`: arquitetura mínima dentro do que o plano cobre (ex.: uma instância com Docker Compose, ou serviços gerenciados). Prefira a opção mais simples que roda tudo; liste o custo esperado e o que acontece quando o plano acaba.
3. Infra como código no repositório (`infra/`), com `README` de `apply` e de `destroy`. Segredos fora do código.
4. HTTPS, banco sem exposição pública, backup/snapshot se o serviço permitir.
5. Como a conta fecha no fim do plano: guarde prints, o IaC, o README com a arquitetura e um vídeo curto do fluxo funcionando em `docs/evidencias/`. O link ao vivo é bônus, não a entrega.

Pronto quando: o fluxo completo funciona na URL pública; `destroy` foi testado ou documentado com o resultado esperado; evidências estão no repositório.

### Fase 7: documentação

1. Reescreva `README.md`: o que é, arquitetura (diagrama), como rodar (`docker compose`), testes, decisões (links para os ADRs), segurança (link para `docs/seguranca.md`), e uma nota de que a monografia descreve a versão da tag `monografia-original`.
2. Mantenha `CONTEXT.md` como única fonte do vocabulário; adicione os termos novos (Centavos, Chave do totem).
3. Gere três rascunhos de post (antes/depois de segurança, MongoDB→PostgreSQL com a recarga atômica, testes e CI) a partir de `docs/aprendizados/`. O Arthur edita e publica.

Pronto quando: um desenvolvedor novo sobe o projeto lendo só o README; os links do README abrem.

### Fase 8: leitor NFC com o celular

Acrescentada depois da Fase 7, por ideia do Arthur: trocar a leitura simulada pelo NFC do celular, para demonstrar o fluxo de um totem real sem comprar um leitor. Decisões no [ADR 0004](adr/0004-leitor-nfc.md).

1. Seed com um Usuário fictício por chaveiro NFC (o Número de série é o UID que o Chrome entrega); o Usuário `1` sai.
2. Página `/leitor` para o celular (Web NFC), que envia cada leitura para `POST /api/card-reads`.
3. A tela inicial ouve as leituras por SSE (`GET /api/card-reads/events`) e abre a Sessão de atendimento; o campo de digitação sai.
4. O e2e simula o Leitor com o mesmo `POST`.
5. README com o passo a passo do celular (`adb reverse`).

Pronto quando: encostar um chaveiro no celular abre a Sessão de atendimento do Usuário certo na tela do Totem; o e2e passa sem NFC.
