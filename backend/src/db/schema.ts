import { sql } from 'drizzle-orm';
import { check, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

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
