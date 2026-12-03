import { describe, expect, it } from 'vitest';
import { publishCardRead } from '@/server/card-reads';
import { GET } from './route';

async function readChunk(reader: ReadableStreamDefaultReader<Uint8Array>) {
	const { value } = await reader.read();
	return new TextDecoder().decode(value);
}

describe('GET /api/card-reads/events', () => {
	it('abre um fluxo SSE sem cache nem compressão', () => {
		const controller = new AbortController();
		const response = GET(new Request('http://localhost', { signal: controller.signal }));

		expect(response.headers.get('Content-Type')).toBe('text/event-stream');
		// no-transform: sem ele, a compressão do Next segura os eventos no buffer.
		expect(response.headers.get('Cache-Control')).toBe('no-cache, no-transform');
		controller.abort();
	});

	it('envia cada leitura como evento e para de ouvir quando a tela fecha', async () => {
		const controller = new AbortController();
		const response = GET(new Request('http://localhost', { signal: controller.signal }));
		const reader = response.body!.getReader();
		expect(await readChunk(reader)).toBe('retry: 2000\n\n');

		expect(publishCardRead('1d:e6:39:d5')).toBe(1);
		expect(await readChunk(reader)).toBe('data: {"serialNumber":"1d:e6:39:d5"}\n\n');

		controller.abort();
		expect(publishCardRead('1d:e6:39:d5')).toBe(0);
	});
});
