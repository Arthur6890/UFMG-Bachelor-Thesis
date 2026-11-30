export type SubmitRechargeResult = { ok: true } | { ok: false; message: string };

const DEFAULT_ERROR = 'Não foi possível fazer a Recarga.';

export async function submitRecharge(
	serialNumber: string,
	value: string,
): Promise<SubmitRechargeResult> {
	const response = await fetch(
		`http://127.0.0.1:3001/user/${serialNumber}/${encodeURIComponent(value)}`,
		{ method: 'POST' },
	);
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
