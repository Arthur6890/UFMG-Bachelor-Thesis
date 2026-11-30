import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './src/db/test-database-url';

// Fixa o env dos testes: os valores do shell de quem roda não podem mudar o resultado.
const env = { PORT: '3001', MAX_RECHARGE_CENTS: '50000', DATABASE_URL: TEST_DATABASE_URL };

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: 'unit',
					include: ['src/**/*.test.ts'],
					exclude: ['src/**/*.int.test.ts'],
					env,
				},
			},
			{
				test: {
					name: 'integration',
					include: ['src/**/*.int.test.ts'],
					env,
					globalSetup: ['./src/db/test-global-setup.ts'],
					// Os arquivos de integração compartilham o banco totem_test: um de cada vez.
					fileParallelism: false,
				},
			},
		],
	},
});
