# Segurança: antes e depois

Comparação entre a versão da monografia (tag `monografia-original`) e a versão atual, pelos itens do **OWASP Top 10 (edição 2021, a numeração usada no plano)** que se aplicam a este sistema.

Os commits citados são os que levaram cada fase para a `main` (squash ou merge do PR).

| Item OWASP | Antes (monografia) | Depois | Onde foi corrigido |
|---|---|---|---|
| **A01 Quebra de controle de acesso** | API aberta: quem soubesse o endereço consultava o Saldo e fazia Recarga em qualquer Carteirinha | A API exige `Authorization: Bearer <TOTEM_API_KEY>` e responde 401 sem ela, com comparação em tempo constante. A chave fica só no servidor do Next (BFF) e nunca chega ao navegador ([ADR 0002](adr/0002-autenticacao-do-totem.md)). A rota do BFF continua aberta (ver Fora do escopo) | `0b7f1fa` (Fase 3) |
| **A03 Injeção** | Valor da Recarga vindo da URL com `parseFloat`, sem validação: `-500` diminuía o Saldo e `0x10` virava 0 | Corpo validado com Zod (`amountCents` numérico) e regra de negócio em `validateRechargeAmount` (inteiro, positivo, até o limite). SQL só por parâmetros do Drizzle (`balance_cents + $1`), nunca por concatenação | `bdd3d5a` (Fase 1), `a71d76b` (Fase 2), `0b7f1fa` (Fase 3) |
| **A04 Design inseguro** | Recarga com `findOne` + `save`: duas Recargas simultâneas se sobrescreviam (das 50 de um teste, 49 sumiram). Saldo em float, sem limite por Recarga, sem restrições no banco | Recarga atômica numa instrução, Saldo em centavos inteiros, `check (balance_cents >= 0)`, `serial_number unique`, limite por Recarga (`MAX_RECHARGE_CENTS`) e rate limit por chave (429) | `bdd3d5a` (Fase 1), `a71d76b` (Fase 2), `0b7f1fa` (Fase 3) |
| **A05 Configuração insegura** | CORS `*`, registrado a cada requisição; URL do banco fixa no código; erro 500 devolvendo o texto da exceção; `X-Powered-By: Express` | CORS uma vez, só para `ALLOWED_ORIGIN`; helmet (CSP, `nosniff`, sem `X-Powered-By`); limite de 1 KB no corpo (413); env validado com Zod (a API não sobe com configuração inválida); erros sempre genéricos para o cliente | `a71d76b` (Fase 2), `0b7f1fa` (Fase 3) |
| **A06 Componentes vulneráveis** | Next 14.0.1 com vulnerabilidades críticas (RCE no otimizador de imagem); `yarn.lock` e `package-lock.json` misturados | Next 16, React 19, Node 26 LTS, Express 5; `npm audit --omit=dev` sem vulnerabilidades nos dois pacotes; um lockfile por pacote; Dependabot semanal | `909cb3b` (Fase 0), `9984896` (Next 16), `0b7f1fa` (Fase 3, Express 5) |
| **A09 Falhas de log e monitoramento** | Nenhum registro das Recargas; erros só no console, e às vezes devolvidos ao cliente | Tabela `recharges` com toda tentativa (Número de série, valor, instante, resultado), gravada na mesma transação da Recarga quando ela dá certo; erros inesperados logados no servidor com o detalhe e nunca devolvidos | `0b7f1fa` (Fase 3) |

## Como conferir

```bash
# Sem chave: 401
curl -i -X POST http://127.0.0.1:3001/users/1/recharges -H "Content-Type: application/json" -d '{"amountCents":100}'

# Com chave e valor inválido (negativo, texto, 1e9): 400 com lista de erros
curl -X POST http://127.0.0.1:3001/users/1/recharges -H "Authorization: Bearer $TOTEM_API_KEY" \
  -H "Content-Type: application/json" -d '{"amountCents":-500}'

# Com o banco parado: 500 com "Erro interno. Tente de novo.", sem SQL nem stack
docker compose stop postgres
```

Os testes de integração em `backend/src/app.int.test.ts` cobrem 400, 401, 404, 413, 429, CORS e os cabeçalhos de segurança.

## Fora do escopo (por enquanto)

- **HTTPS:** só no deploy, com o CloudFront da branch `feat/fase-6-deploy-aws` (ADR 0003 daquela branch).
- **Autenticação do Usuário:** o Totem é autoatendimento por aproximação, então quem está na frente dele pode usá-lo (ver ADR 0002).
- **Rota do BFF sem autenticação própria:** `/api/users/...` não exige chave nem login. A chave protege a API, mas quem alcançar o servidor do Next faz uma Recarga. Hoje só é alcançável em `127.0.0.1` (compose); exposta na rede, ficaria aberta. Limitam o estrago o `MAX_RECHARGE_CENTS` e o rate limit.
- **Autenticação do Leitor:** `POST /api/card-reads` não tem chave. Ele só é alcançável pelo próprio PC e pelo celular no cabo USB, e só aceita `application/json`, o que obriga um preflight de CORS que o Next não libera. O UID do chaveiro também pode ser clonado (ver [ADR 0004](adr/0004-leitor-nfc.md)).
- **Rotação da chave do Totem:** manual, trocando nos dois `.env`.
