import { afterAll, describe, expect, it, vi } from 'vitest';
import { pool } from './client';

afterAll(async () => {
	await pool.end();
});

describe('pool', () => {
	// Bug: com o banco reiniciando, o pg emite 'error' no pool por uma conexão ociosa.
	// Sem listener, o Node trata como erro não capturado e derruba a API inteira.
	it('não derruba o processo quando uma conexão ociosa cai', () => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		expect(() => pool.emit('error', new Error('terminating connection'))).not.toThrow();
		expect(consoleError).toHaveBeenCalled();
		consoleError.mockRestore();
	});
});
