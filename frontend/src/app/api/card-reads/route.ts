import { cardReadSchema } from '@/app/utils/card-read';
import { publishCardRead } from '@/server/card-reads';

// Sem chave: o Totem só é exposto em 127.0.0.1, e o celular chega pelo cabo USB (adb reverse). Ver ADR 0004.
export async function POST(request: Request) {
	// Só application/json: um site aberto no navegador do Totem não manda esse tipo sem preflight de CORS.
	const mediaType = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
	if (mediaType !== 'application/json') {
		return Response.json({ message: 'Envie JSON.' }, { status: 415 });
	}
	const parsed = cardReadSchema.safeParse(await request.json().catch(() => null));
	if (!parsed.success) {
		return Response.json({ message: 'Número de série inválido' }, { status: 400 });
	}
	if (publishCardRead(parsed.data.serialNumber) === 0) {
		return Response.json(
			{ message: 'Nenhuma tela do Totem esperando a leitura.' },
			{ status: 409 },
		);
	}
	return new Response(null, { status: 202 });
}
