import { db, pool } from './client';
import { users } from './schema';

// Um Usuário fictício por chaveiro NFC (MIFARE Classic 1K). O Número de série é o UID de fábrica,
// no formato em que o Chrome o entrega pelo Web NFC. Não há dados de produção a migrar da versão antiga.
const seedUsers: (typeof users.$inferInsert)[] = [
	{ serialNumber: '1d:e6:39:d5', name: 'Ana', surname: 'Beatriz Souza', balanceCents: 4250 },
	{ serialNumber: '3d:ca:39:d5', name: 'Bruno', surname: 'Carvalho Lima', balanceCents: 1890 },
	{ serialNumber: 'fd:32:30:d4', name: 'Carla', surname: 'Mendes Rocha', balanceCents: 0 },
	{ serialNumber: 'fd:28:30:d5', name: 'Diego', surname: 'Ferreira Alves', balanceCents: 12075 },
	{ serialNumber: '7d:9b:30:d4', name: 'Elisa', surname: 'Martins Costa', balanceCents: 560 },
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
