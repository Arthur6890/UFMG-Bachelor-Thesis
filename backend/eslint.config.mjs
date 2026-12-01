import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier/flat';

export default tseslint.config(
	js.configs.recommended,
	tseslint.configs.recommended,
	prettier,
	{
		rules: {
			'@typescript-eslint/no-explicit-any': 'error',
			// O Express só reconhece tratador de erro com 4 parâmetros, mesmo sem usar o último.
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
			'no-console': ['error', { allow: ['info', 'warn', 'error'] }],
		},
	},
	{ ignores: ['dist/', 'node_modules/'] },
);
