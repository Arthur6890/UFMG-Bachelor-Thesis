import { reaisToCents } from './reais-to-cents';

export type SubmitRechargeResult = { ok: true } | { ok: false; message: string };

const DEFAULT_ERROR = 'Não foi possível fazer a Recarga.';

export async function submitRecharge(
	serialNumber: string,
	value: string,
): Promise<SubmitRechargeResult> {
	const amountCents = reaisToCents(value);
	if (Number.isNaN(amountCents)) {
		return { ok: false, message: 'Valor de recarga inválido' };
	}
	const response = await fetch(`/api/users/${encodeURIComponent(serialNumber)}/recharges`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ amountCents }),
	});
	if (response.ok) {
		return { ok: true };
	}
	const body: unknown = await response.json().catch(() => null);
	const message =
		body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
			? body.message
			: DEFAULT_ERROR;
	return { ok: false, message };
}
