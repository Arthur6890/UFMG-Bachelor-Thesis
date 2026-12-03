import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendCardRead } from './send-card-read';

function mockFetch(response: Response) {
	const fetchMock = vi.fn().mockResolvedValue(response);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('sendCardRead', () => {
	it('envia o Número de série lido ao servidor do Totem', async () => {
		const fetchMock = mockFetch(new Response(null, { status: 202 }));
		expect(await sendCardRead('1d:e6:39:d5')).toEqual({ ok: true });
		expect(fetchMock).toHaveBeenCalledWith('/api/card-reads', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ serialNumber: '1d:e6:39:d5' }),
		});
	});

	it('nem envia quando o celular não entregou o Número de série', async () => {
		const fetchMock = mockFetch(new Response(null, { status: 202 }));
		expect(await sendCardRead('')).toEqual({
			ok: false,
			message: 'Não foi possível ler o número de série desta Carteirinha.',
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('devolve a mensagem do servidor quando a leitura é recusada', async () => {
		const message = 'Nenhuma tela do Totem esperando a leitura.';
		mockFetch(new Response(JSON.stringify({ message }), { status: 409 }));
		expect(await sendCardRead('1d:e6:39:d5')).toEqual({ ok: false, message });
	});

	it('trata falha de rede com mensagem em português', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
		expect(await sendCardRead('1d:e6:39:d5')).toEqual({
			ok: false,
			message: 'Sem conexão com o sistema. Verifique a rede e tente de novo.',
		});
	});
});
