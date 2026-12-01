import { env } from './env';

export type AmountValidation =
	{ ok: true } | { ok: false; error: 'INVALID_AMOUNT' | 'ABOVE_LIMIT' };

export function validateRechargeAmount(amountCents: number): AmountValidation {
	if (!Number.isInteger(amountCents) || amountCents <= 0) {
		return { ok: false, error: 'INVALID_AMOUNT' };
	}
	if (amountCents > env.MAX_RECHARGE_CENTS) {
		return { ok: false, error: 'ABOVE_LIMIT' };
	}
	return { ok: true };
}
