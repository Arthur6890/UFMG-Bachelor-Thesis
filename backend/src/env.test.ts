import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const DATABASE_URL = 'postgres://user:pass@localhost:5433/totem';

describe('parseEnv', () => {
	it('usa os padrões quando só DATABASE_URL existe', () => {
		expect(parseEnv({ DATABASE_URL })).toEqual({
			PORT: 3001,
			MAX_RECHARGE_CENTS: 50000,
			DATABASE_URL,
		});
	});

	it('lê os valores definidos', () => {
		expect(parseEnv({ DATABASE_URL, PORT: '4000', MAX_RECHARGE_CENTS: '10000' })).toEqual({
			PORT: 4000,
			MAX_RECHARGE_CENTS: 10000,
			DATABASE_URL,
		});
	});

	it('exige DATABASE_URL com mensagem clara', () => {
		expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
	});

	it.each(['nao-e-url', 'http://localhost/totem', 'mysql://user:pass@localhost/totem'])(
		'recusa DATABASE_URL que não é do Postgres: %s',
		(value) => {
			expect(() => parseEnv({ DATABASE_URL: value })).toThrow(/DATABASE_URL/);
		},
	);

	it.each(['abc', '0', '-1', '10.5'])(
		'recusa MAX_RECHARGE_CENTS=%s com mensagem clara',
		(value) => {
			expect(() => parseEnv({ DATABASE_URL, MAX_RECHARGE_CENTS: value })).toThrow(
				/MAX_RECHARGE_CENTS/,
			);
		},
	);
});
