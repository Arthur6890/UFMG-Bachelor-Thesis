import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
	window.addEventListener('storage', onChange);
	return () => window.removeEventListener('storage', onChange);
}

// Devolve a string crua: o snapshot precisa ser estável entre renders, e um objeto vindo de JSON.parse não seria.
export function useLocalStorageItem(key: string): string | null {
	return useSyncExternalStore(
		subscribe,
		() => localStorage.getItem(key),
		() => null,
	);
}
