import { db, pool } from './client';
import { users } from './schema';

// Os mesmos dados de frontend/src/mock/user.ts. Não há dados de produção a migrar da versão antiga.
const seedUsers: (typeof users.$inferInsert)[] = [
	{
		serialNumber: '1',
		name: 'Arthur',
		surname: 'Pereira Ramos Amaral',
		balanceCents: 50012,
		profilePhotoUrl: null,
	},
];

async function main() {
	try {
		// Rodar de novo não duplica nem sobrescreve: Usuário já existente fica como está.
		const inserted = await db
			.insert(users)
			.values(seedUsers)
			.onConflictDoNothing({ target: users.serialNumber })
			.returning({ serialNumber: users.serialNumber });
		console.info(`Seed: ${inserted.length} Usuário(s) inserido(s).`);
	} finally {
		await pool.end();
	}
}

main().catch((error: unknown) => {
	console.error('Falha no seed:', error);
	process.exit(1);
});
