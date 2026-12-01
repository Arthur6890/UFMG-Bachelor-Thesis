import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchUser } from './fetch-user';

const user = {
	serialNumber: '1',
	name: 'arthur',
	surname: 'Amaral',
	balanceCents: 10000,
	profilePhotoUrl: null,
};

function mockFetch(implementation: () => Promise<Response>) {
	const fetchMock = vi.fn().mockImplementation(implementation);
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

function jsonResponse(status: number, body: unknown) {
	return new Response(JSON.stringify(body), { status });
}

afterEach(() => vi.unstubAllGlobals());

describe('fetchUser', () => {
	it('busca o Usuário no BFF, com o Número de série codificado', async () => {
		const fetchMock = mockFetch(async () => jsonResponse(200, { data: user }));
		expect(await fetchUser('a/1')).toEqual({ ok: true, user });
		expect(fetchMock).toHaveBeenCalledWith('/api/users/a%2F1');
	});

	it('não oferece tentar de novo quando a Carteirinha não existe (404)', async () => {
		mockFetch(async () => jsonResponse(404, { message: 'Usuário não encontrado' }));
		expect(await fetchUser('999')).toEqual({
			ok: false,
			message: 'Usuário não encontrado',
			retryable: false,
		});
	});

	it.each([
		[429, 'Muitas requisições. Tente de novo em instantes.'],
		[502, 'Serviço indisponível. Tente de novo.'],
		[500, 'Erro interno. Tente de novo.'],
	])('oferece tentar de novo em erro temporário (%i)', async (status, message) => {
		mockFetch(async () => jsonResponse(status, { message }));
		expect(await fetchUser('1')).toEqual({ ok: false, message, retryable: true });
	});

	it('trata falha de rede com mensagem em português', async () => {
		mockFetch(async () => {
			throw new TypeError('Failed to fetch');
		});
		expect(await fetchUser('1')).toEqual({
			ok: false,
			message: 'Sem conexão com o sistema. Verifique a rede e tente de novo.',
			retryable: true,
		});
	});

	it('usa mensagem padrão quando o erro não traz mensagem', async () => {
		mockFetch(async () => new Response('<html>', { status: 503 }));
		expect(await fetchUser('1')).toEqual({
			ok: false,
			message: 'Não foi possível buscar seus dados.',
			retryable: true,
		});
	});
});
