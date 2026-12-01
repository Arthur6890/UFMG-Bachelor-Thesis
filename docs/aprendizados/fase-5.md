# Fase 5: Docker e CI

**Problema:** rodar o projeto exigia Node, Postgres e quatro passos na ordem certa, e nada conferia automaticamente um PR: lint, testes e segredos dependiam de alguém lembrar de rodar.

**Correção:** um Dockerfile multi-stage por pacote. Cada um compila num estágio e roda no outro só com o necessário (o Next em modo `standalone`), como usuário `node`, sem root, e com healthcheck. O `docker-compose.yml` sobe Postgres, um serviço `migrate` (migração e seed, e termina), a API (sem porta exposta: só o Next fala com ela) e o Totem. O CI do GitHub Actions roda lint, typecheck, testes, integração e e2e contra Postgres, build das imagens, gitleaks, Semgrep e o título do PR em conventional commits, com as actions fixadas por SHA.

**Por quê:** `depends_on` com `service_completed_successfully` garante a ordem (banco saudável → migração → API saudável → Totem) sem script de espera. A API fora da rede do host é o ADR 0002 aplicado à infraestrutura. Fixar as actions por SHA impede que a tag de uma action de terceiros seja trocada por código malicioso.

**Evidência:** num clone limpo, `cp .env.example .env && docker compose up --build` subiu tudo saudável na primeira vez, e o fluxo completo funcionou no navegador (Saldo de R$ 500,12 para R$ 520,12, Recarga registrada na auditoria). O Semgrep pegou, antes do primeiro CI, a falta de `cooldown` no Dependabot (proteção contra pacote malicioso recém-publicado).

**Frase para post:** "Um comando sobe banco, migração, API e Totem na ordem certa. E nenhum PR entra sem passar por testes, e2e, gitleaks e Semgrep."
