import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useUserLookup } from './use-user-lookup';

const replace = vi.fn();
// Mesmo objeto a cada render, como o roteador do Next (senão o efeito rodaria de novo a cada render).
const router = { replace };
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const user = {
	serialNumber: '1',
	name: 'arthur',
	surname: 'Amaral',
	balanceCents: 10000,
	profilePhotoUrl: null,
};

function mockFetchSequence(...responses: (Response | Error)[]) {
	const fetchMock = vi.fn();
	for (const response of responses) {
		if (response instanceof Error) fetchMock.mockRejectedValueOnce(response);
		else fetchMock.mockResolvedValueOnce(response);
	}
	vi.stubGlobal('fetch', fetchMock);
	return fetchMock;
}

beforeEach(() => {
	sessionStorage.setItem('serialNumber', '1');
});

afterEach(() => {
	sessionStorage.clear();
	localStorage.clear();
	vi.unstubAllGlobals();
	replace.mockReset();
});

describe('useUserLookup', () => {
	it('começa carregando e mostra o Usuário quando a busca dá certo', async () => {
		mockFetchSequence(new Response(JSON.stringify({ data: user }), { status: 200 }));
		const { result } = renderHook(() => useUserLookup());
		expect(result.current.status).toBe('loading');
		await waitFor(() => expect(result.current.status).toBe('loaded'));
		expect(result.current).toMatchObject({ status: 'loaded', user });
	});

	it('guarda o Usuário para a tela de Recarga', async () => {
		mockFetchSequence(new Response(JSON.stringify({ data: user }), { status: 200 }));
		const { result } = renderHook(() => useUserLookup());
		await waitFor(() => expect(result.current.status).toBe('loaded'));
		expect(JSON.parse(localStorage.getItem('userData') ?? 'null')).toEqual({ data: user });
	});

	it('mostra o erro e busca de novo quando pedem para tentar de novo', async () => {
		const fetchMock = mockFetchSequence(
			new TypeError('Failed to fetch'),
			new Response(JSON.stringify({ data: user }), { status: 200 }),
		);
		const { result } = renderHook(() => useUserLookup());
		await waitFor(() => expect(result.current.status).toBe('error'));
		expect(result.current).toMatchObject({ status: 'error', retryable: true });

		act(() => result.current.retry());
		expect(result.current.status).toBe('loading');
		await waitFor(() => expect(result.current.status).toBe('loaded'));
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('não oferece tentar de novo para Carteirinha inexistente', async () => {
		mockFetchSequence(
			new Response(JSON.stringify({ message: 'Usuário não encontrado' }), { status: 404 }),
		);
		const { result } = renderHook(() => useUserLookup());
		await waitFor(() => expect(result.current.status).toBe('error'));
		expect(result.current).toMatchObject({
			status: 'error',
			message: 'Usuário não encontrado',
			retryable: false,
		});
	});

	it('volta para o início quando não há Número de série na sessão', async () => {
		sessionStorage.clear();
		const fetchMock = mockFetchSequence();
		renderHook(() => useUserLookup());
		await waitFor(() => expect(replace).toHaveBeenCalledWith('/'));
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
