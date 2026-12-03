# Fase 8: leitor NFC com o celular

**Problema:** a leitura da Carteirinha, o primeiro passo do Totem, era um campo de texto. Na demonstração, isso não parecia um totem, e comprar um leitor NFC só para o protótipo não valia a pena.

**Correção:** o celular Android virou o Leitor. A página `/leitor` usa Web NFC no Chrome e manda o UID de fábrica do chaveiro para o servidor do Totem (`POST /api/card-reads`). A tela inicial recebe a leitura na hora por SSE e abre a Sessão de atendimento. O celular chega ao Totem pelo cabo USB com `adb reverse`, e o Chrome trata `localhost` como contexto seguro, então não precisa de HTTPS. O seed ganhou um Usuário por chaveiro, e o e2e simula o Leitor com o mesmo `POST`.

**Por quê:** antes de escrever código, dois testes de 5 minutos (NFC Tools e a página de exemplo do Google) provaram que o celular lia os chaveiros e que o Chrome entregava o UID. SSE em vez de polling porque, num totem real, o leitor também empurra o evento para a tela. E SSE em vez de WebSocket porque o aviso só vai num sentido e cabe numa route handler do Next.

**Evidência:** testes de unidade da rota (202, 400, 409, 415), do fluxo SSE e do hook da tela. O e2e passa contra o servidor standalone da imagem Docker, o que prova que a compressão do Next não segura os eventos (`Cache-Control: no-transform`). E a demonstração real foi feita com os chaveiros.

**Frase para post:** "Sem comprar hardware: o NFC do celular virou o leitor do totem, com um cabo USB e uma conexão SSE."
