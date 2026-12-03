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
		const source = new EventSource('/api/card-reads/events');
		source.onopen = () => setConnected(true);
		source.onerror = () => setConnected(false);
		source.onmessage = (event) => {
			const parsed = parseEvent(event.data);
			if (parsed?.success) onReadRef.current(parsed.data.serialNumber);
		};
		return () => source.close();
	}, []);

	return connected;
}
