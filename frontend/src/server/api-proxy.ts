import { z } from 'zod';

// Só no servidor do Next: sem o prefixo NEXT_PUBLIC_, estas variáveis nunca vão para o navegador (ADR 0002).
const serverEnvSchema = z.object({
	API_URL: z.url({ protocol: /^https?$/ }),
	TOTEM_API_KEY: z.string().min(32),
});

function jsonResponse(status: number, body: unknown) {
	return Response.json(body, { status });
}

// BFF: o navegador chama /api/... do próprio site, e só este código conhece a chave da API.
export async function forwardToApi(path: string, init: RequestInit): Promise<Response> {
	const env = serverEnvSchema.safeParse(process.env);
	if (!env.success) {
		console.error(
			'BFF sem configuração válida:',
			env.error.issues.map((i) => i.path.join('.')),
		);
		return jsonResponse(500, { message: 'Erro interno. Tente de novo.' });
	}
	try {
		const response = await fetch(`${env.data.API_URL}${path}`, {
			...init,
			headers: {
				Authorization: `Bearer ${env.data.TOTEM_API_KEY}`,
				'Content-Type': 'application/json',
			},
			cache: 'no-store',
		});
		return new Response(await response.text(), {
			status: response.status,
			headers: { 'Content-Type': 'application/json' },
		});
	} catch (error) {
		console.error('API fora do ar:', error);
		return jsonResponse(502, { message: 'Serviço indisponível. Tente de novo.' });
	}
}
