import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import useUserRecharge from './use-user-recharge';

afterEach(() => localStorage.clear());

describe('useUserRecharge', () => {
	it('devolve string vazia quando não há Recarga salva', () => {
		const { result } = renderHook(() => useUserRecharge());
		expect(result.current).toBe('');
	});

	it('devolve o valor da Recarga salvo no localStorage', () => {
		localStorage.setItem('userRecharge', JSON.stringify('25'));
		const { result } = renderHook(() => useUserRecharge());
		expect(result.current).toBe('25');
	});
});
