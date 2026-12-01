import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { MIGRATIONS_FOLDER } from './migrations-folder';

// Aplica as migrações versionadas no banco de teste antes dos testes de integração.
export default async function setup() {
	const connectionString = process.env.TEST_DATABASE_URL;
	if (!connectionString) {
		throw new Error(
			'Testes de integração precisam do .env da raiz: cp .env.example .env && docker compose up -d --wait postgres',
		);
	}
	const pool = new Pool({ connectionString });
	try {
		await migrate(drizzle(pool), { migrationsFolder: MIGRATIONS_FOLDER });
	} finally {
		await pool.end();
	}
}
