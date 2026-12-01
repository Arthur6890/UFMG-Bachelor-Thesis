import { afterEach, describe, expect, it, vi } from 'vitest';
import { submitRecharge } from './submit-recharge';

function mockFetch(response: Response) {
	const fetchMock = vi.fn().mockResolvedValue(response);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe('submitRecharge', () => {
	it('envia o valor em centavos para o BFF do próprio site', async () => {
		const fetchMock = mockFetch(new Response('{}', { status: 201 }));
		await submitRecharge('1', '25,50');
		expect(fetchMock).toHaveBeenCalledWith('/api/users/1/recharges', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ amountCents: 2550 }),
		});
	});

	it('codifica o Número de série na URL', async () => {
		const fetchMock = mockFetch(new Response('{}', { status: 201 }));
		await submitRecharge('a/b', '1');
		expect(fetchMock.mock.calls[0][0]).toBe('/api/users/a%2Fb/recharges');
	});

	it('nem chama o BFF quando o valor digitado não é dinheiro', async () => {
		const fetchMock = mockFetch(new Response('{}', { status: 201 }));
		expect(await submitRecharge('1', 'abc')).toEqual({
			ok: false,
			message: 'Valor de recarga inválido',
			retryable: false,
		});
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('devolve ok quando a API aceita a Recarga', async () => {
		mockFetch(new Response('{}', { status: 201 }));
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
			retryable: false,
		});
	});

	it('usa uma mensagem padrão quando a resposta de erro não tem mensagem', async () => {
		mockFetch(new Response('Erro interno', { status: 500 }));
		expect(await submitRecharge('1', '25')).toEqual({
			ok: false,
			message: 'Não foi possível fazer a Recarga.',
			retryable: true,
		});
	});

	it('trata falha de rede com mensagem em português e oferece tentar de novo', async () => {
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
		expect(await submitRecharge('1', '25')).toEqual({
			ok: false,
			message: 'Sem conexão com o sistema. Verifique a rede e tente de novo.',
			retryable: true,
		});
	});

	it.each([
		[404, 'Usuário não encontrado'],
		[429, 'Muitas requisições. Tente de novo em instantes.'],
	])('oferece tentar de novo quando a recusa não é do valor (%i)', async (status, message) => {
		mockFetch(new Response(JSON.stringify({ message }), { status }));
		expect(await submitRecharge('1', '25')).toEqual({ ok: false, message, retryable: true });
	});
});
