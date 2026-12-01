import { describe, expect, it } from 'vitest';
import { validateRechargeAmount } from './recharge';

describe('validateRechargeAmount', () => {
	it('aceita um valor positivo', () => {
		expect(validateRechargeAmount(500)).toEqual({ ok: true });
	});

	it('aceita exatamente o limite', () => {
		expect(validateRechargeAmount(50000)).toEqual({ ok: true });
	});

	it.each([
		['zero', 0],
		['negativo', -100],
		['NaN', NaN],
		['não inteiro', 10.5],
		['infinito', Infinity],
	])('rejeita valor %s', (_label, amountCents) => {
		expect(validateRechargeAmount(amountCents)).toEqual({ ok: false, error: 'INVALID_AMOUNT' });
	});

	it('rejeita valor acima do limite', () => {
		expect(validateRechargeAmount(50001)).toEqual({ ok: false, error: 'ABOVE_LIMIT' });
	});
});
