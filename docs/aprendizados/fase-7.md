# Fase 7: documentação

**Problema:** o README ainda descrevia a versão da monografia: MongoDB, Node 18, quatro passos manuais para rodar e uma lista de limitações (sem autenticação, sem testes, sem validação) que já tinham sido corrigidas. Quem chegasse pelo portfólio via o projeto antigo.

**Correção:** README reescrito com antes e depois, diagrama de arquitetura em Mermaid, um comando para rodar, os testes, as decisões (ADRs), a segurança e o deploy na AWS da branch separada. O `CONTEXT.md` ganhou os termos Centavos e Chave do Totem. Referências desatualizadas em `seguranca.md` e `dados-pessoais.md` foram corrigidas. Os três rascunhos de post ficaram fora do repositório.

**Por quê:** o README é a primeira coisa que um recrutador ou um dev novo lê. Se ele mente sobre o estado do código, o resto perde credibilidade. Um diagrama em Mermaid fica no git como texto e muda junto com o código.

**Evidência:** todos os links relativos do README apontam para arquivos que existem (conferido por script). Os links para a branch da Fase 6 e para o ADR 0003 dela abrem no GitHub. O da tag `monografia-original` passa a abrir depois do push da tag.

**Frase para post:** "Documentação desatualizada é pior que nenhuma: ela ensina errado com cara de oficial."
