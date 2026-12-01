import { z } from 'zod';
import { User } from '@/interface/user';
import { NETWORK_ERROR, readErrorMessage } from './api-error';

export type FetchUserResult =
	{ ok: true; user: User['data'] } | { ok: false; message: string; retryable: boolean };

const DEFAULT_ERROR = 'Não foi possível buscar seus dados.';

// Resposta do BFF é entrada externa: um 200 fora do formato vira erro, não tela quebrada.
const userResponseSchema = z.object({
	data: z.object({
		serialNumber: z.string(),
		name: z.string(),
		surname: z.string(),
		balanceCents: z.number().int(),
		profilePhotoUrl: z.string().nullable(),
	}),
});

export async function fetchUser(serialNumber: string): Promise<FetchUserResult> {
	let response: Response;
	try {
		response = await fetch(`/api/users/${encodeURIComponent(serialNumber)}`);
	} catch {
		return { ok: false, message: NETWORK_ERROR, retryable: true };
	}
	if (response.ok) {
		const body = userResponseSchema.safeParse(await response.json().catch(() => null));
		return body.success
			? { ok: true, user: body.data.data }
			: { ok: false, message: DEFAULT_ERROR, retryable: true };
	}
	return {
		ok: false,
		message: await readErrorMessage(response, DEFAULT_ERROR),
		// Carteirinha inexistente ou serial inválido não mudam tentando de novo: só voltando ao início.
		retryable: response.status !== 404 && response.status !== 400,
	};
}
