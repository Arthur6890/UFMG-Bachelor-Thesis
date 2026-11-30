import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { Pool } from 'pg';
import { MIGRATIONS_FOLDER } from './migrations-folder';
import { TEST_DATABASE_URL } from './test-database-url';

// Aplica as migrações versionadas no banco de teste antes dos testes de integração.
export default async function setup() {
	const pool = new Pool({ connectionString: TEST_DATABASE_URL });
	try {
		await migrate(drizzle(pool), { migrationsFolder: MIGRATIONS_FOLDER });
	} finally {
		await pool.end();
	}
}
