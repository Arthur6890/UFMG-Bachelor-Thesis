export const NETWORK_ERROR = 'Sem conexão com o sistema. Verifique a rede e tente de novo.';

// O BFF devolve { message } em português; se o corpo vier diferente, a tela usa a mensagem padrão.
export async function readErrorMessage(response: Response, fallback: string): Promise<string> {
	const body: unknown = await response.json().catch(() => null);
	return body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
		? body.message
		: fallback;
}
