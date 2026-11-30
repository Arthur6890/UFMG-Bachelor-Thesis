import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitRecharge } from './submit-recharge';

function mockFetch(response: Response) {
	const fetchMock = vi.fn().mockResolvedValue(response);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('submitRecharge', () => {
	it('envia o valor para a API, codificado na URL', async () => {
		const fetchMock = mockFetch(new Response('{}', { status: 200 }));
		await submitRecharge('1', '25,50');
		expect(fetchMock).toHaveBeenCalledWith('http://127.0.0.1:3001/user/1/25%2C50', {
			method: 'POST',
		});
	});

	it('devolve ok quando a API aceita a Recarga', async () => {
		mockFetch(new Response('{}', { status: 200 }));
		expect(await submitRecharge('1', '25')).toEqual({ ok: true });
	});

	it('devolve a mensagem da API quando a Recarga é recusada', async () => {
		mockFetch(
			new Response(JSON.stringify({ message: 'Valor acima do limite de recarga' }), {
				status: 400,
			}),
		);
		expect(await submitRecharge('1', '600')).toEqual({
			ok: false,
			message: 'Valor acima do limite de recarga',
		});
	});

	it('usa uma mensagem padrão quando a resposta de erro não tem mensagem', async () => {
		mockFetch(new Response('Erro interno', { status: 500 }));
		expect(await submitRecharge('1', '25')).toEqual({
			ok: false,
			message: 'Não foi possível fazer a Recarga.',
		});
	});
});
