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

// Só dígitos, com até 2 casas decimais separadas por vírgula ou ponto ("25", "25,50", "0.29").
const REAIS_FORMAT = /^\d+([.,]\d{1,2})?$/;

// shortcut: a API ainda recebe reais na URL; some na Fase 3, quando o corpo passar a trazer amountCents.
export function reaisToCents(reais: string): number {
	if (!REAIS_FORMAT.test(reais)) {
		return NaN;
	}
	// Com no máximo 2 casas, Math.round só corrige o erro de ponto flutuante (0.29 * 100 = 28.999...).
	return Math.round(Number(reais.replace(',', '.')) * 100);
}
