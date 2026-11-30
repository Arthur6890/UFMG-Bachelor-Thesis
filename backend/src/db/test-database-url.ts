// Banco dos testes de integração: o totem_test do docker-compose, com o usuário e a senha fictícios do .env.example.
// Se você trocou POSTGRES_USER/POSTGRES_PASSWORD no seu .env, ajuste aqui também.
export const TEST_DATABASE_URL = 'postgres://totem:totem_dev_password@127.0.0.1:5433/totem_test';
