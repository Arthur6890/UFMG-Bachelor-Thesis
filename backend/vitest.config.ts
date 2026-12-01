import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { defineConfig } from 'vitest/config';

// Credenciais do Postgres vêm do .env da raiz, o mesmo que o docker-compose usa para criar o banco.
const rootEnvFile = path.resolve(__dirname, '..', '.env');
const root = existsSync(rootEnvFile) ? parseEnv(readFileSync(rootEnvFile, 'utf8')) : {};
const testDatabaseUrl =
	root.POSTGRES_USER && root.POSTGRES_PASSWORD && root.POSTGRES_DB
		? `postgres://${encodeURIComponent(root.POSTGRES_USER)}:${encodeURIComponent(root.POSTGRES_PASSWORD)}@127.0.0.1:5433/${root.POSTGRES_DB}_test`
		: '';
// O globalSetup roda neste mesmo processo e lê daqui (ou falha explicando o que fazer).
process.env.TEST_DATABASE_URL = testDatabaseUrl;

// Fixa o env dos testes: os valores do shell de quem roda não podem mudar o resultado.
const env = {
	PORT: '3001',
	MAX_RECHARGE_CENTS: '50000',
	// Limite baixo para o teste de 429 não precisar de 60 requisições.
	RATE_LIMIT_PER_MINUTE: '5',
	TOTEM_API_KEY: 'chave-de-teste-com-pelo-menos-32-caracteres',
	ALLOWED_ORIGIN: 'http://localhost:3000',
};

export default defineConfig({
	test: {
		projects: [
			{
				test: {
					name: 'unit',
					include: ['src/**/*.test.ts'],
					exclude: ['src/**/*.int.test.ts'],
					// Unidade nunca conecta: a URL só precisa passar na validação do env.
					env: { ...env, DATABASE_URL: 'postgres://unit:unit@127.0.0.1:1/unit' },
				},
			},
			{
				test: {
					name: 'integration',
					include: ['src/**/*.int.test.ts'],
					env: { ...env, DATABASE_URL: testDatabaseUrl },
					globalSetup: ['./src/db/test-global-setup.ts'],
					// Os arquivos de integração compartilham o banco de teste: um de cada vez.
					fileParallelism: false,
				},
			},
		],
	},
});
