import { describe, expect, it } from 'vitest';
import { getInitials } from './get-initials';

describe('getInitials', () => {
	it('usa a primeira letra do nome e do sobrenome', () => {
		expect(getInitials('Arthur', 'Pereira Ramos Amaral')).toBe('AP');
	});

	it('devolve as iniciais em maiúscula', () => {
		expect(getInitials('arthur', 'amaral')).toBe('AA');
	});

	it('ignora espaços nas pontas', () => {
		expect(getInitials('  ana ', '  souza')).toBe('AS');
	});

	it('usa só o nome quando não há sobrenome', () => {
		expect(getInitials('Arthur', '')).toBe('A');
	});
});
