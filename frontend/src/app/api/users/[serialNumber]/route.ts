import { forwardToApi, usersApiPath } from '@/server/api-proxy';

export async function GET(
	_request: Request,
	{ params }: RouteContext<'/api/users/[serialNumber]'>,
) {
	const path = usersApiPath((await params).serialNumber);
	if (!path) {
		return Response.json({ message: 'Usuário não encontrado' }, { status: 404 });
	}
	return forwardToApi(path, { method: 'GET' });
}
