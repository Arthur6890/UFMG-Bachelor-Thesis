# Fase 2: MongoDB → PostgreSQL

**Problema:** a Recarga lia o Usuário, somava no código e salvava (`findOne` + `save`). Duas Recargas ao mesmo tempo liam o mesmo Saldo, e uma sobrescrevia a outra. O Saldo era float em reais, e nada no banco impedia Número de série duplicado ou Saldo negativo.

**Correção:** PostgreSQL 19 com Drizzle (ADR 0001). O Saldo virou `balance_cents integer` com `check (>= 0)`, e o Número de série ganhou `unique`. A Recarga virou uma instrução só: `UPDATE users SET balance_cents = balance_cents + $1 WHERE serial_number = $2 RETURNING ...`. As migrações ficam versionadas em `backend/drizzle/`, e os testes de integração rodam contra um Postgres real no docker-compose, nunca contra um mock.

**Por quê:** quem soma é o banco, sobre o valor atual da linha, com a linha travada durante o `UPDATE`. Não existe janela entre ler e gravar. As restrições ficam no banco porque o código pode ter bug; o banco é a última barreira.

**Evidência:** o teste dispara 50 Recargas de R$ 1 ao mesmo tempo. Com a versão "lê, soma e grava", o Saldo final foi R$ 11,00 em vez de R$ 60,00: 49 Recargas sumiram. Com o `UPDATE` atômico, deu R$ 60,00.

**Bônus:** ao derrubar o banco, a API inteira caía (evento `error` do pool do `pg` sem listener). Agora ela responde 500 genérico e volta sozinha quando o banco sobe.

**Frase para post:** "Na versão da monografia, 50 Recargas ao mesmo tempo viravam uma. O conserto foi trocar duas queries por uma."
