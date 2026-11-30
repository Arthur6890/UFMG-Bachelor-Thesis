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

	it.each([
		['NaN', NaN],
		['não inteiro', 10.5],
	])('rejeita saldo atual %s (dado ruim no banco)', (_label, balanceCents) => {
		expect(applyRecharge(balanceCents, 500)).toEqual({ ok: false, error: 'INVALID_BALANCE' });
	});
});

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
