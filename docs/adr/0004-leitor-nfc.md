# ADR 0004: leitor NFC com o celular

- **Status:** aceito
- **Data:** 2026-12-03
- **Decisão de:** Arthur

> O número 0003 é o ADR de hospedagem, que vive na branch `feat/fase-6-deploy-aws`.

## Contexto

A leitura da Carteirinha era simulada: o Número de série era digitado na tela inicial. Um totem real tem um leitor NFC embutido, mas comprar um só para o protótipo não vale a pena. O Arthur tem um celular Android com NFC e chaveiros MIFARE Classic 1K (13,56 MHz).

Dois testes confirmaram o caminho antes de escrever código. No app NFC Tools, o celular leu os chaveiros. Na página de exemplo de Web NFC do Google, o Chrome do Android entregou o UID de fábrica de cada chaveiro (`serialNumber`, como `1d:e6:39:d5`).

## Decisão

O celular faz o papel do **Leitor** embutido no Totem:

- **Leitor (`/leitor`, no celular):** página do próprio Totem que usa Web NFC (`NDEFReader`). Cada Carteirinha encostada vira um `POST /api/card-reads` com o Número de série. O Número de série é o UID de fábrica do chip, então não é preciso gravar nada nos chaveiros.
- **Conexão por USB:** `adb reverse tcp:3000 tcp:3000` faz o celular enxergar o Totem como `http://localhost:3000`. O Chrome só libera Web NFC em contexto seguro, e `localhost` conta como seguro. Assim não é preciso HTTPS nem Wi-Fi.
- **Aviso à tela por SSE:** a tela inicial abre `GET /api/card-reads/events` (Server-Sent Events). O servidor do Next repassa cada leitura na hora, e a tela segue o fluxo de sempre (`/dados` → `/recarga` → `/sucesso`). Num totem real, o programa do leitor também empurra o evento para a tela, em vez de a tela perguntar de tempos em tempos.
- **Sem digitação:** o campo de texto da tela inicial saiu. O e2e e o CI, que não têm NFC, simulam o Leitor com o mesmo `POST`.
- **Seed:** 5 Usuários fictícios, um por chaveiro. O Usuário `1` saiu.

## Alternativas consideradas

- **Polling** (a tela pergunta a cada segundo): menos código, mas atrasa até 1 s e faz requisições à toa. Rejeitada: o SSE é o modelo de um totem real e cabe numa route handler.
- **WebSocket:** bidirecional, mas o aviso só vai do servidor para a tela, e o WebSocket exige um servidor à parte do Next. Rejeitada.
- **Gravar um texto (NDEF) em cada chaveiro:** só seria preciso se o Chrome não entregasse o UID. Ele entrega.
- **Comprar um leitor USB (PC/SC):** custo, e o navegador não fala com ele sem um programa local. Rejeitada.
- **Chave ou código de pareamento no Leitor:** protege mais, mas acrescenta um passo à demonstração. Rejeitada por enquanto (ver Consequências).

## Consequências

- **Rota sem chave:** `POST /api/card-reads` aceita leituras de quem alcança o Totem. Hoje isso é só o próprio PC (o compose expõe a porta 3000 em `127.0.0.1`) e o celular pelo cabo. A rota só aceita `Content-Type: application/json`. Assim, um site aberto no navegador do Totem não consegue enviar uma leitura sem passar pelo preflight de CORS, que o Next não libera. Em qualquer rede aberta, a rota precisaria de autenticação.
- **UID não é segredo:** o UID de um MIFARE Classic pode ser lido e clonado. Uma carteirinha real usaria leitura autenticada (por exemplo, MIFARE DESFire). Para simular o Totem, o UID basta.
- **Um processo só:** a lista de telas que esperam leitura fica na memória do servidor do Next. Com mais de uma instância, seria preciso um pub/sub externo (Redis, Postgres `LISTEN/NOTIFY`).
- **Leitura perdida:** se nenhuma tela estiver na tela inicial (por exemplo, no meio de outra Sessão de atendimento), a rota responde 409 e o celular mostra "Nenhuma tela do Totem esperando a leitura". O Usuário encosta de novo depois.
- **Só Chrome no Android:** Web NFC não existe no iPhone nem no Chrome de desktop. A página `/leitor` explica isso quando abre num navegador sem NFC.
