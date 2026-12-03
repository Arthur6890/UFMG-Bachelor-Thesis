import { describe, expect, it, vi } from 'vitest';
import { publishCardRead, subscribeCardReads } from './card-reads';

describe('leituras da Carteirinha', () => {
	it('entrega o Número de série a cada tela inscrita e conta quantas receberam', () => {
		const first = vi.fn();
		const second = vi.fn();
		const unsubscribeFirst = subscribeCardReads(first);
		const unsubscribeSecond = subscribeCardReads(second);

		expect(publishCardRead('1d:e6:39:d5')).toBe(2);
		expect(first).toHaveBeenCalledWith('1d:e6:39:d5');
		expect(second).toHaveBeenCalledWith('1d:e6:39:d5');

		unsubscribeFirst();
		unsubscribeSecond();
	});

	it('não entrega mais nada depois de cancelar a inscrição', () => {
		const listener = vi.fn();
		const unsubscribe = subscribeCardReads(listener);
		unsubscribe();

		expect(publishCardRead('1d:e6:39:d5')).toBe(0);
		expect(listener).not.toHaveBeenCalled();
	});
});
