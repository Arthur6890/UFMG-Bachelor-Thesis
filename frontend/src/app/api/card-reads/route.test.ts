import { afterEach, describe, expect, it, vi } from 'vitest';
import { subscribeCardReads } from '@/server/card-reads';
import { POST } from './route';

function post(body: string, contentType = 'application/json') {
	return POST(
		new Request('http://localhost/api/card-reads', {
			method: 'POST',
			headers: { 'Content-Type': contentType },
			body,
		}),
	);
}

let unsubscribe = () => {};
afterEach(() => unsubscribe());

describe('POST /api/card-reads', () => {
	it('repassa o Número de série lido para a tela do Totem', async () => {
		const listener = vi.fn();
		unsubscribe = subscribeCardReads(listener);

		const response = await post(JSON.stringify({ serialNumber: ' 1d:e6:39:d5 ' }));

		expect(response.status).toBe(202);
		expect(listener).toHaveBeenCalledWith('1d:e6:39:d5');
	});

	it('avisa o Leitor quando nenhuma tela do Totem está esperando', async () => {
		const response = await post(JSON.stringify({ serialNumber: '1d:e6:39:d5' }));
		expect(response.status).toBe(409);
		expect(await response.json()).toEqual({
			message: 'Nenhuma tela do Totem esperando a leitura.',
		});
	});

	it.each([
		['sem Número de série', '{}'],
		['Número de série vazio', JSON.stringify({ serialNumber: '  ' })],
		['Número de série longo demais', JSON.stringify({ serialNumber: 'a'.repeat(65) })],
		['corpo que não é JSON', 'nao-e-json'],
	])('recusa %s', async (_case, body) => {
		const listener = vi.fn();
		unsubscribe = subscribeCardReads(listener);

		const response = await post(body);

		expect(response.status).toBe(400);
		expect(await response.json()).toEqual({ message: 'Número de série inválido' });
		expect(listener).not.toHaveBeenCalled();
	});

	// Um site qualquer aberto no navegador do Totem consegue mandar text/plain sem preflight de CORS.
	it.each(['text/plain', 'text/plain; charset=application/json'])(
		'recusa Content-Type %s',
		async (contentType) => {
			const listener = vi.fn();
			unsubscribe = subscribeCardReads(listener);

			const response = await post(JSON.stringify({ serialNumber: '1d:e6:39:d5' }), contentType);

			expect(response.status).toBe(415);
			expect(listener).not.toHaveBeenCalled();
		},
	);
});
