import { afterEach, describe, expect, it, vi } from 'vitest';
import { forwardToApi } from './api-proxy';

function mockFetch(implementation: () => Promise<Response>) {
	const fetchMock = vi.fn().mockImplementation(implementation);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

afterEach(() => {
	vi.unstubAllGlobals();
	vi.unstubAllEnvs();
});

describe('forwardToApi', () => {
	it('chama a API com a chave do Totem, que só existe no servidor', async () => {
		const fetchMock = mockFetch(async () => new Response('{}', { status: 200 }));
		await forwardToApi('/users/1', { method: 'GET' });
		expect(fetchMock).toHaveBeenCalledWith('http://api.test/users/1', {
			method: 'GET',
			headers: {
				Authorization: `Bearer ${process.env.TOTEM_API_KEY}`,
				'Content-Type': 'application/json',
			},
			cache: 'no-store',
		});
	});

	it('repassa o status e o corpo da API', async () => {
		mockFetch(
			async () =>
				new Response(JSON.stringify({ message: 'Usuário não encontrado' }), { status: 404 }),
		);
		const response = await forwardToApi('/users/999', { method: 'GET' });
		expect(response.status).toBe(404);
		expect(await response.json()).toEqual({ message: 'Usuário não encontrado' });
	});

	it('responde 502 sem detalhe interno quando a API está fora do ar', async () => {
		mockFetch(async () => {
			throw new TypeError('fetch failed: connect ECONNREFUSED 127.0.0.1:3001');
		});
		const response = await forwardToApi('/users/1', { method: 'GET' });
		expect(response.status).toBe(502);
		expect(await response.json()).toEqual({ message: 'Serviço indisponível. Tente de novo.' });
	});

	it('responde 500 sem detalhe quando o servidor está sem a chave configurada', async () => {
		vi.stubEnv('TOTEM_API_KEY', '');
		const fetchMock = mockFetch(async () => new Response('{}', { status: 200 }));
		const response = await forwardToApi('/users/1', { method: 'GET' });
		expect(response.status).toBe(500);
		expect(await response.json()).toEqual({ message: 'Erro interno. Tente de novo.' });
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
