# Fase 1: rede de segurança de testes

**Problema:** a regra da Recarga vivia dentro da rota (`user.balance += parseFloat(recharge)`), sem nenhum teste. A API aceitava valor negativo (que diminuía o Saldo), `NaN` e qualquer valor alto, como `1e9`.

**Correção:** a regra virou uma função pura, `applyRecharge(balanceCents, amountCents)`, que devolve `{ ok, balanceCents }` ou `{ ok: false, error }`. Ela rejeita zero, negativo, `NaN`, valor não inteiro e valor acima de `MAX_RECHARGE_CENTS` (variável de ambiente validada com Zod, padrão 50000). A rota responde 400 nesses casos e aceita valor com vírgula ("25,50"), validando o formato. A tela de Recarga mostra a mensagem de erro em vez de ir para "Recarga Finalizada!". Vitest roda nos dois pacotes: 34 testes no backend e 16 no frontend.

**Por quê:** uma função pura testa-se sem banco e sem servidor, e o teste vira a especificação da regra. Retornar o erro em vez de lançar exceção obriga quem chama a tratar os dois casos, porque o TypeScript não deixa ler `balanceCents` sem checar `ok`. Escrever o teste antes e vê-lo falhar prova que ele detecta o problema. Para código que já existia, quebrei a implementação de propósito e vi o teste falhar.

**Evidência:** `curl -X POST /user/1/-5` antes devolvia 200 e diminuía o Saldo; agora devolve 400 `Valor de recarga inválido`. `1e9` devolve 400 `Valor acima do limite de recarga`.

**Frase para post:** "Na versão da monografia, dava para recarregar R$ -500 na carteirinha. Um teste de 3 linhas teria pegado isso."
