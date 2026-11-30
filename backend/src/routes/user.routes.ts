import express, { Request, Response } from 'express';
import { reaisToCents, validateRechargeAmount } from '../recharge';
import { findUserBySerial, rechargeUser } from '../users';

const router = express.Router();

router.get('/user/:serialNumber', async (req: Request, res: Response) => {
	try {
		const user = await findUserBySerial(req.params.serialNumber);
		if (!user) {
			return res.status(404).json({ message: 'Usuário não encontrado' });
		}
		return res.status(200).json({ data: user });
	} catch (error) {
		console.error('Erro ao buscar Usuário:', error);
		return res.status(500).json({ message: 'Erro ao buscar usuário' });
	}
});

router.post('/user/:serialNumber/:recharge', async (req: Request, res: Response) => {
	try {
		const amountCents = reaisToCents(req.params.recharge);
		const validation = validateRechargeAmount(amountCents);
		if (!validation.ok) {
			const message =
				validation.error === 'ABOVE_LIMIT'
					? 'Valor acima do limite de recarga'
					: 'Valor de recarga inválido';
			return res.status(400).json({ message });
		}
		const user = await rechargeUser(req.params.serialNumber, amountCents);
		if (!user) {
			return res.status(404).json({ message: 'Usuário não encontrado' });
		}
		return res.status(200).json({ data: user });
	} catch (error) {
		// O erro do Postgres traz o SQL da query: fica só no log, nunca na resposta.
		console.error('Erro ao realizar Recarga:', error);
		return res.status(500).json({ message: 'Erro ao realizar operação' });
	}
});

export default router;
