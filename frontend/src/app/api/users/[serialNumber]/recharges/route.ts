import { forwardToApi } from '@/server/api-proxy';

export async function POST(
	request: Request,
	{ params }: RouteContext<'/api/users/[serialNumber]/recharges'>,
) {
	const { serialNumber } = await params;
	return forwardToApi(`/users/${encodeURIComponent(serialNumber)}/recharges`, {
		method: 'POST',
		body: await request.text(),
	});
}
