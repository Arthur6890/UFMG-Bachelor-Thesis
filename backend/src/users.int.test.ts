import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, pool } from './db/client';
import { recharges, users } from './db/schema';
import { findUserBySerial, rechargeUser, recordRechargeAttempt } from './users';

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

async function auditLog() {
	return db
		.select({
			serialNumber: recharges.serialNumber,
			amountCents: recharges.amountCents,
			result: recharges.result,
		})
		.from(recharges);
}

beforeEach(async () => {
	await db.delete(recharges);
	await db.delete(users);
});

afterAll(async () => {
	// Não deixa dado para o próximo a usar o banco de teste (o e2e usa o mesmo totem_test).
	await db.delete(recharges);
	await db.delete(users);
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
	it('soma o valor ao Saldo, devolve o Usuário e registra a Recarga', async () => {
		await db.insert(users).values(arthur);
		expect(await rechargeUser('1', 2550)).toEqual({
			ok: true,
			user: { ...arthur, balanceCents: 3550, profilePhotoUrl: null },
		});
		expect(await findUserBySerial('1')).toMatchObject({ balanceCents: 3550 });
		expect(await auditLog()).toEqual([{ serialNumber: '1', amountCents: 2550, result: 'success' }]);
	});

	it('recusa Número de série inexistente e registra a tentativa', async () => {
		expect(await rechargeUser('999', 100)).toEqual({ ok: false, error: 'USER_NOT_FOUND' });
		expect(await auditLog()).toEqual([
			{ serialNumber: '999', amountCents: 100, result: 'user_not_found' },
		]);
	});

	it('não perde nenhuma de 50 Recargas concorrentes', async () => {
		await db.insert(users).values(arthur);
		await Promise.all(Array.from({ length: 50 }, () => rechargeUser('1', 100)));
		expect(await findUserBySerial('1')).toMatchObject({ balanceCents: 1000 + 5000 });
		expect(await auditLog()).toHaveLength(50);
	});

	it.each([
		[-100, -100],
		[0, 0],
		// Valor que não cabe na coluna inteira é registrado sem o valor.
		[10.5, null],
	])(
		'recusa valor inválido (%d) sem mexer no Saldo e registra a tentativa',
		async (amount, logged) => {
			await db.insert(users).values(arthur);
			expect(await rechargeUser('1', amount)).toEqual({ ok: false, error: 'INVALID_AMOUNT' });
			expect(await findUserBySerial('1')).toMatchObject({ balanceCents: 1000 });
			expect(await auditLog()).toEqual([
				{ serialNumber: '1', amountCents: logged, result: 'invalid_amount' },
			]);
		},
	);

	it.each([
		[50001, 50001],
		[1e12, null],
	])('recusa valor acima do limite (%d) e registra a tentativa', async (amount, logged) => {
		await db.insert(users).values(arthur);
		expect(await rechargeUser('1', amount)).toEqual({ ok: false, error: 'ABOVE_LIMIT' });
		expect(await findUserBySerial('1')).toMatchObject({ balanceCents: 1000 });
		expect(await auditLog()).toEqual([
			{ serialNumber: '1', amountCents: logged, result: 'above_limit' },
		]);
	});
});

describe('recordRechargeAttempt', () => {
	afterEach(() => vi.restoreAllMocks());

	// Auditoria de recusa é melhor esforço: se o banco falha, o Usuário ainda recebe o 400 certo.
	it('não lança quando a gravação da tentativa recusada falha', async () => {
		vi.spyOn(db, 'insert').mockImplementation(() => {
			throw new Error('banco fora do ar');
		});
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		await expect(recordRechargeAttempt('1', 100, 'invalid_amount')).resolves.toBeUndefined();
		expect(consoleError).toHaveBeenCalled();
	});

	it('registra uma tentativa recusada antes de chegar à Recarga', async () => {
		await recordRechargeAttempt('1', null, 'invalid_amount');
		expect(await auditLog()).toEqual([
			{ serialNumber: '1', amountCents: null, result: 'invalid_amount' },
		]);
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

	// Teto do integer (ADR 0001): o banco recusa em vez de corromper o Saldo.
	it('recusa Recarga que passaria do teto do Saldo', async () => {
		await db.insert(users).values({ ...arthur, balanceCents: 2_147_483_600 });
		expect(await pgErrorCode(rechargeUser('1', 100))).toBe('22003');
		expect(await findUserBySerial('1')).toMatchObject({ balanceCents: 2_147_483_600 });
		// A transação desfaz tudo: nenhuma Recarga registrada como feita.
		expect(await auditLog()).toEqual([]);
	});
});
