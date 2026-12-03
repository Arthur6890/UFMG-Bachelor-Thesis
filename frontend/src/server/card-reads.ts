type Listener = (serialNumber: string) => void;

// globalThis: o Next pode carregar este módulo uma vez por rota; a lista de telas precisa ser uma só no processo.
// shortcut: só funciona com um processo do Next; com mais de um, troque por um pub/sub externo (Redis, Postgres LISTEN).
const store = globalThis as unknown as { totemCardReadListeners?: Set<Listener> };
const listeners = (store.totemCardReadListeners ??= new Set());

// Devolve quantas telas receberam a leitura (0 = nenhuma tela do Totem esperando).
export function publishCardRead(serialNumber: string): number {
	listeners.forEach((listener) => listener(serialNumber));
	return listeners.size;
}

export function subscribeCardReads(listener: Listener): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}
