import { env } from './env';

export type RechargeResult =
	| { ok: true; balanceCents: number }
	| { ok: false; error: 'INVALID_AMOUNT' | 'ABOVE_LIMIT' | 'INVALID_BALANCE' };

export function applyRecharge(balanceCents: number, amountCents: number): RechargeResult {
	if (!Number.isInteger(balanceCents)) {
		return { ok: false, error: 'INVALID_BALANCE' };
	}
	if (!Number.isInteger(amountCents) || amountCents <= 0) {
		return { ok: false, error: 'INVALID_AMOUNT' };
	}
	if (amountCents > env.MAX_RECHARGE_CENTS) {
		return { ok: false, error: 'ABOVE_LIMIT' };
	}
	return { ok: true, balanceCents: balanceCents + amountCents };
}

// Só dígitos, com até 2 casas decimais separadas por vírgula ou ponto ("25", "25,50", "0.29").
const REAIS_FORMAT = /^\d+([.,]\d{1,2})?$/;

// shortcut: a API ainda recebe reais; some quando a Fase 2 passar a receber amountCents.
export function reaisToCents(reais: string): number {
	if (!REAIS_FORMAT.test(reais)) {
		return NaN;
	}
	// Com no máximo 2 casas, Math.round só corrige o erro de ponto flutuante (0.29 * 100 = 28.999...).
	return Math.round(Number(reais.replace(',', '.')) * 100);
}
