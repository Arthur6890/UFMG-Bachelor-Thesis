import { z } from 'zod';

const envSchema = z.object({
	PORT: z.coerce.number().int().positive().default(3001),
	MAX_RECHARGE_CENTS: z.coerce.number().int().positive().default(50000),
	DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
	// Segredo compartilhado com o servidor do Next (BFF, ADR 0002); curta demais seria adivinhável.
	TOTEM_API_KEY: z.string().min(32),
	// Origem exata do frontend: CORS nunca com *.
	ALLOWED_ORIGIN: z.url({ protocol: /^https?$/ }),
	RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(60),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(source: Record<string, string | undefined>): Env {
	const result = envSchema.safeParse(source);
	if (!result.success) {
		const problems = result.error.issues.map(
			(issue) => `${issue.path.join('.')}: ${issue.message}`,
		);
		throw new Error(`Variáveis de ambiente inválidas: ${problems.join('; ')}`);
	}
	return result.data;
}

function loadEnv(): Env {
	try {
		return parseEnv(process.env);
	} catch (error) {
		// Sem stack trace: a mensagem já diz qual variável corrigir.
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	}
}

export const env = loadEnv();
