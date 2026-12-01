import express from 'express';
import { z } from 'zod';
import { env } from '../env';
import { findUserBySerial, rechargeUser, recordRechargeAttempt } from '../users';

// Mensagens de validação em português: elas chegam até a tela do Totem.
z.config(z.locales.ptBR());

const router = express.Router();

const paramsSchema = z.object({ serialNumber: z.string().trim().min(1).max(64) });
const rechargeBodySchema = z.object({ amountCents: z.number() });

type FieldError = { path: string; message: string };

function toFieldErrors(error: z.ZodError): FieldError[] {
	return error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

const INVALID_AMOUNT = 'Valor de recarga inválido';
const USER_NOT_FOUND = { message: 'Usuário não encontrado' };

router.get('/users/:serialNumber', async (req, res) => {
	const params = paramsSchema.safeParse(req.params);
	if (!params.success) {
		res
			.status(400)
			.json({ message: 'Número de série inválido', errors: toFieldErrors(params.error) });
		return;
	}
	const user = await findUserBySerial(params.data.serialNumber);
	if (!user) {
		res.status(404).json(USER_NOT_FOUND);
		return;
	}
	res.status(200).json({ data: user });
});

router.post('/users/:serialNumber/recharges', async (req, res) => {
	const params = paramsSchema.safeParse(req.params);
	if (!params.success) {
		res
			.status(400)
			.json({ message: 'Número de série inválido', errors: toFieldErrors(params.error) });
		return;
	}
	const { serialNumber } = params.data;

	const body = rechargeBodySchema.safeParse(req.body);
	if (!body.success) {
		await recordRechargeAttempt(serialNumber, null, 'invalid_amount');
		res.status(400).json({ message: INVALID_AMOUNT, errors: toFieldErrors(body.error) });
		return;
	}

	const outcome = await rechargeUser(serialNumber, body.data.amountCents);
	if (outcome.ok) {
		res.status(201).json({ data: outcome.user });
		return;
	}
	if (outcome.error === 'USER_NOT_FOUND') {
		res.status(404).json(USER_NOT_FOUND);
		return;
	}
	const [message, detail] =
		outcome.error === 'ABOVE_LIMIT'
			? [
					'Valor acima do limite de recarga',
					`O valor máximo de uma Recarga é ${env.MAX_RECHARGE_CENTS} centavos`,
				]
			: [INVALID_AMOUNT, 'O valor deve ser um número inteiro de centavos maior que zero'];
	res.status(400).json({ message, errors: [{ path: 'amountCents', message: detail }] });
});

export default router;
