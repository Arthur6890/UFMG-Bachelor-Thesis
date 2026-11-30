import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

describe('parseEnv', () => {
	it('usa os padrões quando as variáveis não existem', () => {
		expect(parseEnv({})).toEqual({ PORT: 3001, MAX_RECHARGE_CENTS: 50000 });
	});

	it('lê os valores definidos', () => {
		expect(parseEnv({ PORT: '4000', MAX_RECHARGE_CENTS: '10000' })).toEqual({
			PORT: 4000,
			MAX_RECHARGE_CENTS: 10000,
		});
	});

	it.each(['abc', '0', '-1', '10.5'])(
		'recusa MAX_RECHARGE_CENTS=%s com mensagem clara',
		(value) => {
			expect(() => parseEnv({ MAX_RECHARGE_CENTS: value })).toThrow(/MAX_RECHARGE_CENTS/);
		},
	);
});
