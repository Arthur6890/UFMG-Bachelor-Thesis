import { sql } from 'drizzle-orm';
import { check, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const users = pgTable(
	'users',
	{
		id: uuid('id').primaryKey().defaultRandom(),
		serialNumber: text('serial_number').notNull().unique(),
		name: text('name').notNull(),
		surname: text('surname').notNull(),
		// Dinheiro em centavos inteiros: float acumula erro de arredondamento.
		balanceCents: integer('balance_cents').notNull().default(0),
		profilePhotoUrl: text('profile_photo_url'),
		createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
		updatedAt: timestamp('updated_at', { withTimezone: true })
			.notNull()
			.defaultNow()
			.$onUpdate(() => new Date()),
	},
	(table) => [check('balance_cents_non_negative', sql`${table.balanceCents} >= 0`)],
);

export const rechargeResult = pgEnum('recharge_result', [
	'success',
	'invalid_amount',
	'above_limit',
	'user_not_found',
]);

// Auditoria de toda tentativa de Recarga. Sem dado pessoal além do Número de série (LGPD: mínimo necessário).
export const recharges = pgTable('recharges', {
	id: uuid('id').primaryKey().defaultRandom(),
	// Sem chave estrangeira: tentativas com Número de série inexistente também são registradas.
	serialNumber: text('serial_number').notNull(),
	// Nulo quando o valor recebido não cabe num inteiro (texto, fração, valor gigante).
	amountCents: integer('amount_cents'),
	result: rechargeResult('result').notNull(),
	createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});
