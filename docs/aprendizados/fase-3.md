# Fase 3: API segura

**Problema:** a API era aberta. Quem soubesse o endereço consultava o Saldo e fazia Recarga em qualquer Carteirinha. O CORS liberava qualquer origem, não havia limite de requisições nem cabeçalhos de segurança, e nenhuma Recarga deixava registro.

**Correção:** contrato novo (`GET /users/:serialNumber`, `POST /users/:serialNumber/recharges` com `{ amountCents }`), com tudo validado por Zod e resposta 400 com lista de erros. A API passou a exigir uma chave do Totem (401 sem ela) e ganhou helmet, rate limit (429), CORS só para a origem do frontend, limite de 1 KB no corpo e Express 5. Toda tentativa de Recarga entra na tabela `recharges`. O navegador passou a chamar o próprio Next (BFF), e só o servidor do Next conhece a chave (ADR 0002).

**Por quê:** uma chave no JavaScript do navegador é pública: qualquer um copia pelo F12. No servidor do Next, sem o prefixo `NEXT_PUBLIC_`, ela nunca sai de lá. Erro genérico para o cliente e detalhe só no log impede que um atacante aprenda a estrutura do banco pelas mensagens.

**Evidência:** sem chave, a API responde 401. Valor negativo, texto e `1e9` respondem 400. Com o banco parado, a resposta é "Erro interno. Tente de novo.", sem SQL. A chave não aparece em nenhuma página nem nos 23 scripts que o navegador baixa, e o navegador nunca chama a porta da API.

**Frase para post:** "Esconder a chave da API no front-end é como esconder a chave de casa embaixo do tapete com uma placa apontando. A chave do Totem mora no servidor."
