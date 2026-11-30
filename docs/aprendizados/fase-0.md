# Fase 0: fundação

**Problema:** o repositório misturava yarn e npm (três lockfiles), versionava `backend/dist/` (com arquivos de um código que já não existia), desligava o `noImplicitAny` e não tinha lint, formatação nem proteção contra segredos commitados.

**Correção:** npm como gerenciador único, com um lockfile por pacote; `dist/` fora do git; `strict` completo; ESLint 8 + Prettier + `tsc --noEmit` nos dois pacotes; arquivos em kebab-case; Husky rodando `gitleaks protect --staged` no pre-commit; `CLAUDE.md`, `CODING_STANDARDS.md`, template de PR e Dependabot.

**Por quê:** dois lockfiles fazem cada máquina instalar versões diferentes. Artefato de build no git sai de sincronia com o código. Um segredo que chega ao histórico do git precisa ser revogado, porque apagar o arquivo não basta. O hook barra o segredo antes do commit.

**Evidência:** um commit com uma chave AWS fictícia foi bloqueado pelo hook (`leaks found: 2`, `pre-commit script failed`).

**Frase para post:** "Antes de escrever uma linha de feature, arrumei o chão: um gerenciador de pacotes, tipos estritos, lint e um hook que não me deixa commitar uma chave da AWS."
