import { NETWORK_ERROR, readErrorMessage } from './api-error';
import { cardReadSchema } from './card-read';

export type SendCardReadResult = { ok: true } | { ok: false; message: string };

// Usado pela página do Leitor (celular): manda o Número de série lido para a tela do Totem.
export async function sendCardRead(serialNumber: string): Promise<SendCardReadResult> {
	const parsed = cardReadSchema.safeParse({ serialNumber });
	if (!parsed.success) {
		return { ok: false, message: 'Não foi possível ler o número de série desta Carteirinha.' };
	}
	let response: Response;
	try {
		response = await fetch('/api/card-reads', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(parsed.data),
		});
	} catch {
		return { ok: false, message: NETWORK_ERROR };
	}
	if (response.ok) {
		return { ok: true };
	}
	return { ok: false, message: await readErrorMessage(response, 'Leitura não enviada ao Totem.') };
}
