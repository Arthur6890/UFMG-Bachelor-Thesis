import { subscribeCardReads } from '@/server/card-reads';

export const dynamic = 'force-dynamic';

const HEARTBEAT_MS = 15_000;

// SSE: a tela do Totem fica com esta conexão aberta e recebe cada leitura do Leitor na hora.
export function GET(request: Request) {
	const encoder = new TextEncoder();
	let stop = () => {};
	const stream = new ReadableStream<Uint8Array>({
		start(controller) {
			const send = (chunk: string) => {
				// Stream já fechado: esta tela saiu. Sem o catch, o erro impediria a entrega às outras telas.
				try {
					controller.enqueue(encoder.encode(chunk));
				} catch {
					stop();
				}
			};
			const unsubscribe = subscribeCardReads((serialNumber) =>
				send(`data: ${JSON.stringify({ serialNumber })}\n\n`),
			);
			// Comentário SSE periódico: proxies e o próprio navegador não derrubam a conexão parada.
			const heartbeat = setInterval(() => send(': ping\n\n'), HEARTBEAT_MS);
			stop = () => {
				clearInterval(heartbeat);
				unsubscribe();
			};
			request.signal.addEventListener('abort', () => {
				stop();
				// Se o stream já foi cancelado (cancel abaixo), close lança: nada a fechar.
				try {
					controller.close();
				} catch {}
			});
			// Reconexão em 2 s se cair; também faz o navegador receber a resposta logo.
			send('retry: 2000\n\n');
		},
		cancel() {
			stop();
		},
	});
	return new Response(stream, {
		headers: {
			'Content-Type': 'text/event-stream',
			// no-transform: sem ele, a compressão do Next segura os eventos no buffer.
			'Cache-Control': 'no-cache, no-transform',
		},
	});
}
