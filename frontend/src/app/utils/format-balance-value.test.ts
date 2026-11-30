import { describe, expect, it } from 'vitest';
import { formatBalanceValue } from './format-balance-value';

// toLocaleString separa "R$" do número com espaço não separável (U+00A0).
describe('formatBalanceValue', () => {
	it.each([
		[100, 'R$\u00a0100,00'],
		[500.12, 'R$\u00a0500,12'],
		[0, 'R$\u00a00,00'],
		[1234.5, 'R$\u00a01.234,50'],
	])('formata %d como %s', (value, expected) => {
		expect(formatBalanceValue(value)).toBe(expected);
	});
});
