import { defineConfig } from 'vitest/config';

export default defineConfig({
	resolve: { tsconfigPaths: true },
	// globals: a Testing Library só desmonta os hooks entre testes se houver afterEach global.
	test: { environment: 'jsdom', globals: true },
});
