import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { db, pool } from './client';
import { MIGRATIONS_FOLDER } from './migrations-folder';

async function main() {
	try {
		await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
		console.info('Migrações aplicadas.');
	} finally {
		await pool.end();
	}
}

main().catch((error: unknown) => {
	console.error('Falha ao aplicar as migrações:', error);
	process.exit(1);
});
