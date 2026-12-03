# Dados pessoais (LGPD)

Princípio aplicado: **mínimo necessário** (LGPD, art. 6º, III). O Totem só guarda o que precisa para identificar a Carteirinha, mostrar o Saldo e fazer a Recarga.

## O que é guardado e para quê

| Dado | Onde | Finalidade | Quem vê |
|---|---|---|---|
| Número de série da Carteirinha | `users.serial_number` | Identificar o Usuário quando a Carteirinha é aproximada do Totem | API e Totem |
| Nome | `users.name` | Saudar o Usuário na tela ("Bom dia, Arthur!") e confirmar que a Carteirinha é dele | Totem, durante a Sessão de atendimento |
| Sobrenome | `users.surname` | Compor as iniciais mostradas quando não há foto | Totem, durante a Sessão de atendimento |
| Foto de perfil (URL) | `users.profile_photo_url` (opcional) | Confirmação visual de que a Carteirinha é do Usuário | Totem, durante a Sessão de atendimento |
| Saldo | `users.balance_cents` | Mostrar o Saldo e somar as Recargas | Totem, durante a Sessão de atendimento |
| Número de série em cada tentativa de Recarga | `recharges.serial_number` | Auditoria: saber o que foi creditado, quando, e detectar abuso | Só quem tem acesso ao banco |

A tabela `recharges` guarda também o valor, o instante e o resultado da tentativa, mas **nenhum dado pessoal além do Número de série**.

## O que não é guardado

- Nenhum documento (CPF, matrícula), e-mail, telefone ou endereço.
- Nenhum dado de pagamento: a Recarga é creditada sem cobrança (fora do escopo, ver `CONTEXT.md`).
- O `id` interno e as datas de criação e atualização do Usuário não saem da API.

## Fora do banco

- **Navegador do Totem:** durante a Sessão de atendimento, o Usuário (nome, sobrenome, Saldo, foto) e o valor da Recarga ficam no `localStorage`. **Finalizar apaga tudo** para o próximo Usuário.
- **Leitor (celular):** o Número de série lido passa do celular para o servidor do Totem e dele para a tela inicial (SSE), só em memória. Nada é gravado no caminho, e o celular não mostra o número.
- **Logs do servidor:** erros inesperados são logados com o detalhe técnico, que pode incluir o Número de série usado na consulta. Nenhum log é devolvido ao Totem.

## Pendências

- **Retenção:** ainda não há prazo para apagar registros antigos da tabela `recharges`. Precisa ser definido antes de qualquer uso com dados reais.
- **Fotos:** a URL aponta para fora do sistema (o bucket S3 da versão original provavelmente não existe mais). Hoje nenhum Usuário tem foto, e o Totem mostra as iniciais.
