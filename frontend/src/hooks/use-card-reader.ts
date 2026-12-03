import { useEffect, useRef, useState } from 'react';
import { cardReadSchema } from '@/app/utils/card-read';

function parseEvent(data: string) {
	try {
		return cardReadSchema.safeParse(JSON.parse(data));
	} catch {
		return null;
	}
}

// Ouve as leituras do Leitor (SSE) e devolve se a conexão está de pé. O EventSource reconecta sozinho.
export function useCardReader(onRead: (serialNumber: string) => void): boolean {
	const [connected, setConnected] = useState(false);
	const onReadRef = useRef(onRead);
	useEffect(() => {
		onReadRef.current = onRead;
	});

	useEffect(() => {
		let source: EventSource;
		let retry: ReturnType<typeof setTimeout> | undefined;
		const connect = () => {
			source = new EventSource('/api/card-reads/events');
			source.onopen = () => setConnected(true);
			source.onerror = () => {
				setConnected(false);
				// Depois de erro de rede o navegador reconecta sozinho; depois de resposta de erro (500, 502) ele desiste.
				if (source.readyState === EventSource.CLOSED) retry = setTimeout(connect, 3000);
			};
			source.onmessage = (event) => {
				const parsed = parseEvent(event.data);
				if (parsed?.success) onReadRef.current(parsed.data.serialNumber);
			};
		};
		connect();
		return () => {
			clearTimeout(retry);
			source.close();
		};
	}, []);

	return connected;
}
