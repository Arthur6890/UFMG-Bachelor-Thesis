import { describe, expect, it } from 'vitest';
import { formatBalanceValue } from './format-balance-value';

// toLocaleString separa "R$" do número com espaço não separável (U+00A0).
describe('formatBalanceValue', () => {
	it.each([
		[10000, 'R$\u00a0100,00'],
		[50012, 'R$\u00a0500,12'],
		[0, 'R$\u00a00,00'],
		[123450, 'R$\u00a01.234,50'],
		[5, 'R$\u00a00,05'],
	])('formata %i centavos como %s', (cents, expected) => {
		expect(formatBalanceValue(cents)).toBe(expected);
	});
});
