import { eq, sql } from 'drizzle-orm';
import { db } from './db/client';
import { recharges, rechargeResult, users } from './db/schema';
import { validateRechargeAmount } from './recharge';

// Só o que o Totem exibe: id e datas ficam no banco (dado mínimo necessário).
const publicColumns = {
	serialNumber: users.serialNumber,
	name: users.name,
	surname: users.surname,
	balanceCents: users.balanceCents,
	profilePhotoUrl: users.profilePhotoUrl,
};

export type User = Pick<
	typeof users.$inferSelect,
	'serialNumber' | 'name' | 'surname' | 'balanceCents' | 'profilePhotoUrl'
>;

export type RechargeOutcome =
	| { ok: true; user: User }
	| { ok: false; error: 'INVALID_AMOUNT' | 'ABOVE_LIMIT' | 'USER_NOT_FOUND' };

type RechargeResult = (typeof rechargeResult.enumValues)[number];

const INT4_MAX = 2_147_483_647;

export async function findUserBySerial(serialNumber: string): Promise<User | null> {
	const [user] = await db
		.select(publicColumns)
		.from(users)
		.where(eq(users.serialNumber, serialNumber))
		.limit(1);
	return user ?? null;
}

// Registra uma tentativa de Recarga que não mexeu no Saldo (inclusive as recusadas antes da validação do valor).
export async function recordRechargeAttempt(
	serialNumber: string,
	amountCents: number | null,
	result: RechargeResult,
): Promise<void> {
	const fitsColumn =
		amountCents !== null && Number.isInteger(amountCents) && Math.abs(amountCents) <= INT4_MAX;
	try {
		await db
			.insert(recharges)
			.values({ serialNumber, amountCents: fitsColumn ? amountCents : null, result });
	} catch (error) {
		// Melhor esforço: a recusa não mexeu no Saldo, então o Usuário recebe a resposta certa mesmo sem o registro.
		console.error('Falha ao registrar tentativa de Recarga:', error);
	}
}

export async function rechargeUser(
	serialNumber: string,
	amountCents: number,
): Promise<RechargeOutcome> {
	const validation = validateRechargeAmount(amountCents);
	if (!validation.ok) {
		await recordRechargeAttempt(
			serialNumber,
			amountCents,
			validation.error === 'ABOVE_LIMIT' ? 'above_limit' : 'invalid_amount',
		);
		return validation;
	}

	const user = await db.transaction(async (tx) => {
		// Uma instrução só: o banco soma sobre o valor atual, então Recargas simultâneas não se sobrescrevem.
		const [updated] = await tx
			.update(users)
			.set({ balanceCents: sql`${users.balanceCents} + ${amountCents}` })
			.where(eq(users.serialNumber, serialNumber))
			.returning(publicColumns);
		// Na mesma transação: Recarga feita e registro dela entram juntos ou nenhum dos dois.
		if (updated) {
			await tx.insert(recharges).values({ serialNumber, amountCents, result: 'success' });
		}
		return updated;
	});

	if (!user) {
		await recordRechargeAttempt(serialNumber, amountCents, 'user_not_found');
		return { ok: false, error: 'USER_NOT_FOUND' };
	}
	return { ok: true, user };
}
