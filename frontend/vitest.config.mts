import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: { tsconfigPaths: true },
	// globals: a Testing Library só desmonta os hooks entre testes se houver afterEach global.
	test: {
		environment: 'jsdom',
		globals: true,
		// Env fixo do BFF nos testes: o shell de quem roda não muda o resultado.
		env: {
			API_URL: 'http://api.test',
			TOTEM_API_KEY: 'chave-de-teste-com-pelo-menos-32-caracteres',
		},
	},
});
