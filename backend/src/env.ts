import { z } from 'zod';

const envSchema = z.object({
	PORT: z.coerce.number().int().positive().default(3001),
	MAX_RECHARGE_CENTS: z.coerce.number().int().positive().default(50000),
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

export const env = parseEnv(process.env);
