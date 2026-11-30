import { defineConfig } from 'drizzle-kit';

// Só gera migrações a partir do schema: não precisa de conexão com o banco.
export default defineConfig({
	dialect: 'postgresql',
	schema: './src/db/schema.ts',
	out: './drizzle',
});
