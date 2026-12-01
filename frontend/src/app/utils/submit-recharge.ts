import { NETWORK_ERROR, readErrorMessage } from './api-error';
import { reaisToCents } from './reais-to-cents';

export type SubmitRechargeResult =
	{ ok: true } | { ok: false; message: string; retryable: boolean };

export async function submitRecharge(
	serialNumber: string,
	value: string,
): Promise<SubmitRechargeResult> {
	const amountCents = reaisToCents(value);
	if (Number.isNaN(amountCents)) {
		return { ok: false, message: 'Valor de recarga inválido', retryable: false };
	}
	let response: Response;
	try {
		response = await fetch(`/api/users/${encodeURIComponent(serialNumber)}/recharges`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ amountCents }),
		});
	} catch {
		return { ok: false, message: NETWORK_ERROR, retryable: true };
	}
	if (response.ok) {
		return { ok: true };
	}
	return {
		ok: false,
		message: await readErrorMessage(response, 'Não foi possível fazer a Recarga.'),
		// 400 é o valor digitado: o Usuário corrige o campo; o resto pode dar certo tentando de novo.
		retryable: response.status !== 400,
	};
}
