import { forwardToApi } from '@/server/api-proxy';

export async function GET(
	_request: Request,
	{ params }: RouteContext<'/api/users/[serialNumber]'>,
) {
	const { serialNumber } = await params;
	return forwardToApi(`/users/${encodeURIComponent(serialNumber)}`, { method: 'GET' });
}
