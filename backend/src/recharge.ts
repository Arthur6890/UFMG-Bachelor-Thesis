import { env } from './env';

export type RechargeResult =
	{ ok: true; balanceCents: number } | { ok: false; error: 'INVALID_AMOUNT' | 'ABOVE_LIMIT' };

export function applyRecharge(balanceCents: number, amountCents: number): RechargeResult {
	if (!Number.isInteger(amountCents) || amountCents <= 0) {
		return { ok: false, error: 'INVALID_AMOUNT' };
	}
	if (amountCents > env.MAX_RECHARGE_CENTS) {
		return { ok: false, error: 'ABOVE_LIMIT' };
	}
	return { ok: true, balanceCents: balanceCents + amountCents };
}

// shortcut: a API ainda recebe reais; some quando a Fase 2 passar a receber amountCents.
export function reaisToCents(reais: string): number {
	const cents = Number(reais) * 100;
	const rounded = Math.round(cents);
	// Corrige só o erro de ponto flutuante (0.29 * 100 = 28.999...); fração real de centavo fica não inteira e é rejeitada.
	return Math.abs(cents - rounded) < 1e-6 ? rounded : cents;
}
