import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db, pool } from './db/client';
import { users } from './db/schema';
import { findUserBySerial, rechargeUser } from './users';

const arthur = { serialNumber: '1', name: 'arthur', surname: 'Amaral', balanceCents: 1000 };

// O Drizzle embrulha o erro do driver; o código SQLSTATE fica em `cause`.
async function pgErrorCode(promise: Promise<unknown>): Promise<string | undefined> {
	const error: unknown = await promise.then(
		() => undefined,
		(e: unknown) => e,
	);
	const cause = error instanceof Error ? error.cause : undefined;
	return cause && typeof cause === 'object' && 'code' in cause ? String(cause.code) : undefined;
}

beforeEach(async () => {
	await db.delete(users);
});

afterAll(async () => {
	await pool.end();
});

describe('findUserBySerial', () => {
	it('devolve o Usuário com Saldo em centavos e sem foto', async () => {
		await db.insert(users).values(arthur);
		expect(await findUserBySerial('1')).toEqual({ ...arthur, profilePhotoUrl: null });
	});

	it('devolve null para Número de série inexistente', async () => {
		expect(await findUserBySerial('999')).toBeNull();
	});
});

describe('rechargeUser', () => {
	it('soma o valor ao Saldo e devolve o Usuário atualizado', async () => {
		await db.insert(users).values(arthur);
		expect(await rechargeUser('1', 2550)).toMatchObject({ serialNumber: '1', balanceCents: 3550 });
		expect(await findUserBySerial('1')).toMatchObject({ balanceCents: 3550 });
	});

	it('devolve null para Número de série inexistente', async () => {
		expect(await rechargeUser('999', 100)).toBeNull();
	});

	it('não perde nenhuma de 50 Recargas concorrentes', async () => {
		await db.insert(users).values(arthur);
		await Promise.all(Array.from({ length: 50 }, () => rechargeUser('1', 100)));
		expect(await findUserBySerial('1')).toMatchObject({ balanceCents: 1000 + 5000 });
	});
});

describe('restrições do banco', () => {
	it('recusa Número de série duplicado', async () => {
		await db.insert(users).values(arthur);
		expect(await pgErrorCode(db.insert(users).values({ ...arthur, name: 'outro' }))).toBe('23505');
	});

	it('recusa Saldo negativo', async () => {
		expect(await pgErrorCode(db.insert(users).values({ ...arthur, balanceCents: -1 }))).toBe(
			'23514',
		);
	});
});
