import { describe, expect, it } from 'vitest';
import { capitalizeString } from './capitalize-string';

describe('capitalizeString', () => {
	it('deixa só a primeira letra maiúscula', () => {
		expect(capitalizeString('arthur')).toBe('Arthur');
	});

	it('não mexe no resto da palavra', () => {
		expect(capitalizeString('pEREIRA')).toBe('PEREIRA');
	});

	it('devolve string vazia para string vazia', () => {
		expect(capitalizeString('')).toBe('');
	});
});
