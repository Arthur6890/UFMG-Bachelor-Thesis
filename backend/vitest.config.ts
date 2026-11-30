import { defineConfig } from 'vitest/config';

export default defineConfig({
	// Fixa o env dos testes: os valores do shell de quem roda não podem mudar o resultado.
	test: { env: { PORT: '3001', MAX_RECHARGE_CENTS: '50000' } },
});
