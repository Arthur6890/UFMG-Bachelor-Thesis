import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import useUserData from './use-user-data';

const user = {
	data: {
		serialNumber: '1',
		name: 'arthur',
		surname: 'Amaral',
		balanceCents: 10000,
		profilePhotoUrl: null,
	},
};

afterEach(() => localStorage.clear());

describe('useUserData', () => {
	it('devolve null quando não há Usuário salvo', () => {
		const { result } = renderHook(() => useUserData());
		expect(result.current).toBeNull();
	});

	it('devolve o Usuário salvo no localStorage', () => {
		localStorage.setItem('userData', JSON.stringify(user));
		const { result } = renderHook(() => useUserData());
		expect(result.current).toEqual(user);
	});

	it('atualiza quando o localStorage muda em outra aba', () => {
		const { result } = renderHook(() => useUserData());
		act(() => {
			localStorage.setItem('userData', JSON.stringify(user));
			window.dispatchEvent(new StorageEvent('storage', { key: 'userData' }));
		});
		expect(result.current).toEqual(user);
	});
});
