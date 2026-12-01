import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseEnv } from 'node:util';
import { defineConfig, devices } from '@playwright/test';

// Mesmo banco de teste dos testes de integração (totem_test), com as credenciais do .env da raiz.
const rootEnvFile = path.resolve(__dirname, '..', '.env');
const root = existsSync(rootEnvFile) ? parseEnv(readFileSync(rootEnvFile, 'utf8')) : {};
if (!root.POSTGRES_USER || !root.POSTGRES_PASSWORD || !root.POSTGRES_DB) {
	throw new Error(
		'O e2e precisa do .env da raiz: cp .env.example .env && docker compose up -d --wait postgres',
	);
}
const databaseUrl = `postgres://${encodeURIComponent(root.POSTGRES_USER)}:${encodeURIComponent(root.POSTGRES_PASSWORD)}@127.0.0.1:5433/${root.POSTGRES_DB}_test`;

// Portas próprias: o e2e roda ao lado do dev (3000/3001) sem conflito.
const API_PORT = 3101;
const WEB_PORT = 3100;
const TOTEM_API_KEY = 'chave-do-e2e-com-pelo-menos-32-caracteres';
// O standalone não inclui os arquivos estáticos: o Dockerfile copia, e aqui fazemos o mesmo (sem cp, que não existe no Windows).
const COPY_STATIC_INTO_STANDALONE =
	"const fs=require('fs');fs.cpSync('.next/static','.next/standalone/.next/static',{recursive:true});fs.cpSync('public','.next/standalone/public',{recursive:true})";

export default defineConfig({
	testDir: 'e2e',
	// Os testes mexem no mesmo Usuário do banco: um de cada vez.
	workers: 1,
	use: {
		baseURL: `http://localhost:${WEB_PORT}`,
		// 1280x720: a altura em que a logo da UFMG cobria o botão "finalizar".
		viewport: { width: 1280, height: 720 },
		trace: 'retain-on-failure',
	},
	projects: [
		{
			name: 'chromium',
			use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
		},
	],
	webServer: [
		{
			// Migração e seed antes de subir: o Usuário de Número de série "1" sempre existe.
			command: 'npm run db:migrate && npm run db:seed && node dist/server.js',
			cwd: '../backend',
			port: API_PORT,
			timeout: 120_000,
			reuseExistingServer: false,
			env: {
				PORT: String(API_PORT),
				DATABASE_URL: databaseUrl,
				TOTEM_API_KEY,
				ALLOWED_ORIGIN: `http://localhost:${WEB_PORT}`,
				RATE_LIMIT_PER_MINUTE: '600',
			},
		},
		{
			// O mesmo servidor standalone da imagem Docker (frontend/Dockerfile): o e2e testa o que vai ser publicado.
			command: `npm run build && node -e "${COPY_STATIC_INTO_STANDALONE}" && node .next/standalone/server.js`,
			port: WEB_PORT,
			timeout: 300_000,
			reuseExistingServer: false,
			env: {
				API_URL: `http://127.0.0.1:${API_PORT}`,
				TOTEM_API_KEY,
				PORT: String(WEB_PORT),
				HOSTNAME: '127.0.0.1',
			},
		},
	],
});
