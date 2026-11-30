import { describe, expect, it } from 'vitest';
import { applyRecharge, reaisToCents } from './recharge';

describe('applyRecharge', () => {
	it('soma um valor positivo ao saldo', () => {
		expect(applyRecharge(1000, 500)).toEqual({ ok: true, balanceCents: 1500 });
	});

	it('aceita exatamente o limite', () => {
		expect(applyRecharge(0, 50000)).toEqual({ ok: true, balanceCents: 50000 });
	});

	it.each([
		['zero', 0],
		['negativo', -100],
		['NaN', NaN],
		['não inteiro', 10.5],
		['infinito', Infinity],
	])('rejeita valor %s', (_label, amountCents) => {
		expect(applyRecharge(1000, amountCents)).toEqual({ ok: false, error: 'INVALID_AMOUNT' });
	});

	it('rejeita valor acima do limite', () => {
		expect(applyRecharge(1000, 50001)).toEqual({ ok: false, error: 'ABOVE_LIMIT' });
	});
});

describe('reaisToCents', () => {
	it.each([
		['25', 2500],
		['0.29', 29],
		['-5', -500],
	])('converte %s reais em %i centavos', (reais, cents) => {
		expect(reaisToCents(reais)).toBe(cents);
	});

	it('não arredonda frações de centavo, para que applyRecharge as rejeite', () => {
		expect(Number.isInteger(reaisToCents('10.005'))).toBe(false);
	});

	it('devolve NaN para texto que não é número', () => {
		expect(reaisToCents('abc')).toBeNaN();
	});
});
