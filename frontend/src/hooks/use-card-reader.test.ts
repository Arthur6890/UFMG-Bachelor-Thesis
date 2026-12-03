import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCardReader } from './use-card-reader';

// jsdom não tem EventSource: este falso guarda a instância para o teste disparar os eventos.
class FakeEventSource {
	static CLOSED = 2;
	static last: FakeEventSource;
	readyState = 0;
	onopen: (() => void) | null = null;
	onerror: (() => void) | null = null;
	onmessage: ((event: { data: string }) => void) | null = null;
	close = vi.fn();
	constructor(public url: string) {
		FakeEventSource.last = this;
	}
}

beforeEach(() => vi.stubGlobal('EventSource', FakeEventSource));
afterEach(() => vi.unstubAllGlobals());

describe('useCardReader', () => {
	it('mostra se o leitor está conectado, inclusive quando a conexão cai', () => {
		const { result } = renderHook(() => useCardReader(vi.fn()));
		expect(FakeEventSource.last.url).toBe('/api/card-reads/events');
		expect(result.current).toBe(false);

		act(() => FakeEventSource.last.onopen?.());
		expect(result.current).toBe(true);

		act(() => FakeEventSource.last.onerror?.());
		expect(result.current).toBe(false);
	});

	it('entrega o Número de série de cada leitura', () => {
		const onRead = vi.fn();
		renderHook(() => useCardReader(onRead));

		act(() => FakeEventSource.last.onmessage?.({ data: '{"serialNumber":"1d:e6:39:d5"}' }));
		expect(onRead).toHaveBeenCalledWith('1d:e6:39:d5');
	});

	it.each(['nao-e-json', '{}', '{"serialNumber":""}'])('ignora evento inválido: %s', (data) => {
		const onRead = vi.fn();
		renderHook(() => useCardReader(onRead));

		act(() => FakeEventSource.last.onmessage?.({ data }));
		expect(onRead).not.toHaveBeenCalled();
	});

	it('reconecta quando o navegador desiste da conexão (resposta de erro do servidor)', () => {
		vi.useFakeTimers();
		renderHook(() => useCardReader(vi.fn()));
		const first = FakeEventSource.last;

		act(() => {
			first.readyState = FakeEventSource.CLOSED;
			first.onerror?.();
		});
		act(() => vi.advanceTimersByTime(3000));

		expect(FakeEventSource.last).not.toBe(first);
		vi.useRealTimers();
	});

	it('fecha a conexão ao sair da tela', () => {
		const { unmount } = renderHook(() => useCardReader(vi.fn()));
		unmount();
		expect(FakeEventSource.last.close).toHaveBeenCalled();
	});
});
