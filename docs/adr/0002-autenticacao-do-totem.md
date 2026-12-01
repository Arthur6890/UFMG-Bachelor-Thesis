# ADR 0002: autenticação do Totem com BFF e chave de API

- **Status:** aceito
- **Data:** 2026-12-01
- **Decisão de:** Arthur

## Contexto

A API não tinha autenticação nenhuma: quem soubesse o endereço consultava o Saldo e fazia Recarga em qualquer Carteirinha. O Totem é um quiosque sem login de Usuário: quem está na frente dele aproxima a Carteirinha e usa. O que precisa ser autenticado é o **Totem** (o sistema), não a pessoa.

A forma óbvia, uma chave de API no JavaScript do frontend, não protege nada. Tudo o que o navegador recebe pode ser lido (F12, aba Rede ou código-fonte). Quem copiasse a chave chamaria a API direto.

## Decisão

Usar o servidor do Next.js como **BFF (Backend for Frontend)** e uma chave de API do Totem (`TOTEM_API_KEY`):

- O navegador só chama rotas do próprio Next (`/api/users/...`), sem chave.
- As route handlers do Next rodam no servidor. Elas leem `TOTEM_API_KEY` e `API_URL` do ambiente do servidor (sem o prefixo `NEXT_PUBLIC_`, então nunca vão para o navegador) e chamam a API com `Authorization: Bearer <chave>`.
- A API recusa com **401** qualquer chamada sem a chave ou com chave errada. A comparação é feita em tempo constante (`crypto.timingSafeEqual`).
- A chave tem no mínimo 32 caracteres, validada com Zod na inicialização dos dois lados.

## Alternativas consideradas

- **Chave no JavaScript do navegador:** é pública por definição. Rejeitada.
- **Sem autenticação:** mantém a API aberta. Rejeitada.
- **Login de Usuário (senha ou PIN da Carteirinha):** fora do escopo do domínio (ver `CONTEXT.md`). O Totem é autoatendimento por aproximação.

## Consequências

- Quem descobrir o endereço da API não consegue usá-la sem a chave. Em produção (Fase 6), a API pode nem ser exposta à internet: só o servidor do Next fala com ela.
- Quem está na frente do Totem continua podendo usá-lo, porque esse é o propósito dele. Contra abuso por esse caminho valem o limite por Recarga (`MAX_RECHARGE_CENTS`) e o rate limit da API.
- Como toda chamada à API sai do servidor do Next, a API vê um único cliente: o rate limit é por chave, ou seja, um limite para o Totem inteiro.
- A URL da API sai do código do frontend e vira variável de ambiente do servidor (adianta o item 1 da Fase 4).
- A chave precisa ser igual nos dois `.env` (backend e frontend) e trocada se vazar.
