import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from './app';
import { db, pool } from './db/client';
import { recharges, users } from './db/schema';
import { env } from './env';

const auth = { Authorization: `Bearer ${env.TOTEM_API_KEY}` };
const arthur = { serialNumber: '1', name: 'arthur', surname: 'Amaral', balanceCents: 1000 };

beforeEach(async () => {
	await db.delete(recharges);
	await db.delete(users);
	await db.insert(users).values(arthur);
});

afterAll(async () => {
	// Não deixa dado para o próximo a usar o banco de teste (o e2e usa o mesmo totem_test).
	await db.delete(recharges);
	await db.delete(users);
	await pool.end();
});

describe('autenticação', () => {
	it.each([
		['sem chave', {}],
		['com chave errada', { Authorization: `Bearer ${'x'.repeat(32)}` }],
		['com esquema errado', { Authorization: env.TOTEM_API_KEY }],
	])('recusa %s com 401', async (_label, headers) => {
		const response = await request(createApp()).get('/users/1').set(headers);
		expect(response.status).toBe(401);
		expect(response.body).toEqual({ message: 'Não autorizado' });
	});

	it('não faz a Recarga sem chave', async () => {
		const response = await request(createApp())
			.post('/users/1/recharges')
			.send({ amountCents: 100 });
		expect(response.status).toBe(401);
		expect(await db.select().from(recharges)).toEqual([]);
	});
});

describe('GET /users/:serialNumber', () => {
	it('devolve o Usuário', async () => {
		const response = await request(createApp()).get('/users/1').set(auth);
		expect(response.status).toBe(200);
		expect(response.body).toEqual({ data: { ...arthur, profilePhotoUrl: null } });
	});

	it('devolve 404 para Número de série inexistente', async () => {
		const response = await request(createApp()).get('/users/999').set(auth);
		expect(response.status).toBe(404);
		expect(response.body).toEqual({ message: 'Usuário não encontrado' });
	});
});

describe('POST /users/:serialNumber/recharges', () => {
	it('faz a Recarga e devolve 201 com o Usuário atualizado', async () => {
		const response = await request(createApp())
			.post('/users/1/recharges')
			.set(auth)
			.send({ amountCents: 2550 });
		expect(response.status).toBe(201);
		expect(response.body).toEqual({
			data: { ...arthur, balanceCents: 3550, profilePhotoUrl: null },
		});
	});

	it.each([
		['negativo', { amountCents: -100 }, 'Valor de recarga inválido'],
		['zero', { amountCents: 0 }, 'Valor de recarga inválido'],
		['não inteiro', { amountCents: 10.5 }, 'Valor de recarga inválido'],
		['texto', { amountCents: 'abc' }, 'Valor de recarga inválido'],
		['ausente', {}, 'Valor de recarga inválido'],
		['1e9', { amountCents: 1e9 }, 'Valor acima do limite de recarga'],
	])('recusa valor %s com 400 e lista de erros', async (_label, body, message) => {
		const response = await request(createApp()).post('/users/1/recharges').set(auth).send(body);
		expect(response.status).toBe(400);
		expect(response.body).toEqual({
			message,
			errors: [{ path: 'amountCents', message: expect.any(String) }],
		});
		expect(await db.select().from(recharges)).toHaveLength(1);
	});

	it('devolve 404 para Número de série inexistente', async () => {
		const response = await request(createApp())
			.post('/users/999/recharges')
			.set(auth)
			.send({ amountCents: 100 });
		expect(response.status).toBe(404);
		expect(response.body).toEqual({ message: 'Usuário não encontrado' });
	});

	it('recusa JSON malformado com 400 sem texto interno', async () => {
		const response = await request(createApp())
			.post('/users/1/recharges')
			.set({ ...auth, 'Content-Type': 'application/json' })
			.send('{"amountCents":');
		expect(response.status).toBe(400);
		expect(response.body).toEqual({ message: 'Requisição inválida' });
	});

	it('recusa corpo grande demais com 413', async () => {
		const response = await request(createApp())
			.post('/users/1/recharges')
			.set(auth)
			.send({ amountCents: 100, padding: 'x'.repeat(2048) });
		expect(response.status).toBe(413);
		expect(response.body).toEqual({ message: 'Requisição grande demais' });
	});
});

describe('proteções HTTP', () => {
	it('responde 429 depois do limite de requisições por minuto', async () => {
		const app = createApp();
		for (let i = 0; i < env.RATE_LIMIT_PER_MINUTE; i++) {
			expect((await request(app).get('/users/1').set(auth)).status).toBe(200);
		}
		const response = await request(app).get('/users/1').set(auth);
		expect(response.status).toBe(429);
		expect(response.body).toEqual({ message: 'Muitas requisições. Tente de novo em instantes.' });
	});

	it('libera CORS só para a origem configurada, nunca *', async () => {
		const response = await request(createApp())
			.get('/users/1')
			.set({ ...auth, Origin: env.ALLOWED_ORIGIN });
		expect(response.headers['access-control-allow-origin']).toBe(env.ALLOWED_ORIGIN);
	});

	it('não libera CORS para outra origem', async () => {
		const response = await request(createApp())
			.get('/users/1')
			.set({ ...auth, Origin: 'https://evil.example' });
		// O cors responde sempre a origem configurada; o navegador bloqueia quando ela difere do pedido.
		expect(response.headers['access-control-allow-origin']).toBe(env.ALLOWED_ORIGIN);
		expect(response.headers['access-control-allow-origin']).not.toBe('*');
	});

	it('manda os cabeçalhos de segurança e esconde o Express', async () => {
		const response = await request(createApp()).get('/users/1').set(auth);
		expect(response.headers['x-content-type-options']).toBe('nosniff');
		expect(response.headers['x-powered-by']).toBeUndefined();
	});

	it('responde 404 em JSON para rota desconhecida', async () => {
		const response = await request(createApp()).get('/nao-existe').set(auth);
		expect(response.status).toBe(404);
		expect(response.body).toEqual({ message: 'Rota não encontrada' });
	});
});
