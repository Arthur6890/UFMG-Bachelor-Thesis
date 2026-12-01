import { forwardToApi, usersApiPath } from '@/server/api-proxy';

export async function POST(
	request: Request,
	{ params }: RouteContext<'/api/users/[serialNumber]/recharges'>,
) {
	const path = usersApiPath((await params).serialNumber, '/recharges');
	if (!path) {
		return Response.json({ message: 'Usuário não encontrado' }, { status: 404 });
	}
	return forwardToApi(path, { method: 'POST', body: await request.text() });
}
