# Fase 4: frontend

**Problema:** a tela inicial gravava qualquer resposta da busca (até um 404) como se fosse o Usuário, e a `/dados` quebrava. Falha de rede não tinha mensagem. Em telas com 720 px de altura, a logo da UFMG ficava por cima do botão "finalizar" e engolia o clique. O site ainda se chamava "Create Next App", em `lang="en"`. Um clique duplo em "confirmar" fazia duas Recargas.

**Correção:** a busca do Usuário mudou para a `/dados`, com três estados: carregando, erro (com "tentar de novo" quando o erro é temporário) e dados. O Número de série vai pelo `sessionStorage`, nunca pela URL. A `/recarga` mostra o erro, oferece tentar de novo e trava o botão durante o envio. Entraram `lang="pt-BR"`, o título do Totem e a remoção das sobras do create-next-app, e a logo voltou para o fluxo da página. Três testes Playwright cobrem o fluxo inteiro num navegador de verdade, com API e Postgres reais.

**Por quê:** um teste de unidade prova que cada peça funciona sozinha. Só o e2e prova que as telas, o BFF, a API e o banco funcionam juntos, e ele pegou o que os outros testes não pegavam: o botão coberto pela logo e um banco de teste sujo deixado por outra suíte.

**Evidência:** com o CSS antigo, o Playwright falha com "Logo da UFMG intercepts pointer events" no botão "finalizar". Com o CSS novo, os 3 cenários passam em 1280×720.

**Frase para post:** "O teste e2e achou um bug que nenhum teste de unidade acharia: a logo da universidade estava por cima do botão de finalizar."
