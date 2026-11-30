import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '../env';

export const pool = new Pool({ connectionString: env.DATABASE_URL });

// Conexão ociosa que cai (banco reiniciando) vira evento 'error' no pool; sem este listener o processo morre.
// O pool descarta a conexão e abre outra na próxima query.
pool.on('error', (error) => {
	console.error('Conexão ociosa com o Postgres caiu:', error.message);
});

export const db = drizzle(pool);
