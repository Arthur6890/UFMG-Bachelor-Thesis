import { User } from '@/interface/user';
import { NETWORK_ERROR, readErrorMessage } from './api-error';

export type FetchUserResult =
	{ ok: true; user: User['data'] } | { ok: false; message: string; retryable: boolean };

export async function fetchUser(serialNumber: string): Promise<FetchUserResult> {
	let response: Response;
	try {
		response = await fetch(`/api/users/${encodeURIComponent(serialNumber)}`);
	} catch {
		return { ok: false, message: NETWORK_ERROR, retryable: true };
	}
	if (response.ok) {
		const body: User = await response.json();
		return { ok: true, user: body.data };
	}
	return {
		ok: false,
		message: await readErrorMessage(response, 'Não foi possível buscar seus dados.'),
		// Carteirinha inexistente ou serial inválido não mudam tentando de novo: só voltando ao início.
		retryable: response.status !== 404 && response.status !== 400,
	};
}
