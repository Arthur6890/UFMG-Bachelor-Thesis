import { describe, expect, it } from 'vitest';
import { reaisToCents } from './reais-to-cents';

describe('reaisToCents', () => {
	it.each([
		['25', 2500],
		['0.29', 29],
		['25.5', 2550],
		['25,50', 2550],
		['0,05', 5],
		['500', 50000],
	])('converte %s reais em %i centavos', (reais, cents) => {
		expect(reaisToCents(reais)).toBe(cents);
	});

	it.each([
		'abc',
		'',
		' 5 ',
		'-5',
		'+5',
		'0x10',
		'0b11',
		'1e9',
		'10.005',
		'25,',
		',50',
		'1.000,00',
	])('devolve NaN para formato inválido: %j', (reais) => {
		expect(reaisToCents(reais)).toBeNaN();
	});
});
