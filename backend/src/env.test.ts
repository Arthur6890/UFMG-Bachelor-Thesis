import { describe, expect, it } from 'vitest';
import { parseEnv } from './env';

const required = {
	DATABASE_URL: 'postgres://user:pass@localhost:5433/totem',
	TOTEM_API_KEY: 'k'.repeat(32),
	ALLOWED_ORIGIN: 'http://localhost:3000',
};

describe('parseEnv', () => {
	it('usa os padrões quando só as obrigatórias existem', () => {
		expect(parseEnv(required)).toEqual({
			...required,
			PORT: 3001,
			MAX_RECHARGE_CENTS: 50000,
			RATE_LIMIT_PER_MINUTE: 60,
		});
	});

	it('lê os valores definidos', () => {
		expect(
			parseEnv({
				...required,
				PORT: '4000',
				MAX_RECHARGE_CENTS: '10000',
				RATE_LIMIT_PER_MINUTE: '5',
			}),
		).toMatchObject({ PORT: 4000, MAX_RECHARGE_CENTS: 10000, RATE_LIMIT_PER_MINUTE: 5 });
	});

	it.each(['DATABASE_URL', 'TOTEM_API_KEY', 'ALLOWED_ORIGIN'])(
		'exige %s com mensagem clara',
		(name) => {
			expect(() => parseEnv({ ...required, [name]: undefined })).toThrow(new RegExp(name));
		},
	);

	it.each(['nao-e-url', 'http://localhost/totem', 'mysql://user:pass@localhost/totem'])(
		'recusa DATABASE_URL que não é do Postgres: %s',
		(value) => {
			expect(() => parseEnv({ ...required, DATABASE_URL: value })).toThrow(/DATABASE_URL/);
		},
	);

	it('recusa TOTEM_API_KEY curta (menos de 32 caracteres)', () => {
		expect(() => parseEnv({ ...required, TOTEM_API_KEY: 'curta' })).toThrow(/TOTEM_API_KEY/);
	});

	// O cabeçalho Origin do navegador nunca tem barra nem caminho: com eles, o CORS nunca bateria.
	it.each([
		'*',
		'localhost:3000',
		'nao-e-url',
		'http://localhost:3000/',
		'http://localhost:3000/app',
	])('recusa ALLOWED_ORIGIN inválida: %s', (value) => {
		expect(() => parseEnv({ ...required, ALLOWED_ORIGIN: value })).toThrow(/ALLOWED_ORIGIN/);
	});

	it.each(['abc', '0', '-1', '10.5'])(
		'recusa MAX_RECHARGE_CENTS=%s com mensagem clara',
		(value) => {
			expect(() => parseEnv({ ...required, MAX_RECHARGE_CENTS: value })).toThrow(
				/MAX_RECHARGE_CENTS/,
			);
		},
	);
});
