import { eq, sql } from 'drizzle-orm';
import { db } from './db/client';
import { users } from './db/schema';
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

export async function findUserBySerial(serialNumber: string): Promise<User | null> {
	const [user] = await db
		.select(publicColumns)
		.from(users)
		.where(eq(users.serialNumber, serialNumber))
		.limit(1);
	return user ?? null;
}

// Uma instrução só: o banco soma sobre o valor atual, então Recargas simultâneas não se sobrescrevem.
export async function rechargeUser(
	serialNumber: string,
	amountCents: number,
): Promise<User | null> {
	// Quem chama deveria ter validado; se não validou, é bug do chamador, não erro do Usuário.
	const validation = validateRechargeAmount(amountCents);
	if (!validation.ok) {
		throw new RangeError(`Recarga com valor inválido (${validation.error}): ${amountCents}`);
	}
	const [user] = await db
		.update(users)
		.set({ balanceCents: sql`${users.balanceCents} + ${amountCents}` })
		.where(eq(users.serialNumber, serialNumber))
		.returning(publicColumns);
	return user ?? null;
}
