// src/routes/sectionRoutes.ts
import express, { Request, Response } from 'express';
import { User } from '../models/user.model';
import { applyRecharge, reaisToCents } from '../recharge';

const router = express.Router();

router.get('/user/:serialNumber', async (req: Request, res: Response) => {
	try {
		const serialNumber = req.params.serialNumber;
		const user = await User.findOne({ serialNumber: serialNumber });

		if (!user) {
			return res.status(404).json({ message: 'Usuário não encontrado' });
		}

		return res.status(200).json({ data: user });
	} catch {
		return res.status(500).json({ message: 'Erro ao buscar usuário' });
	}
});

router.post('/user/:serialNumber/:recharge', async (req: Request, res: Response) => {
	try {
		const { serialNumber, recharge } = req.params;
		const user = await User.findOne({ serialNumber: serialNumber });

		if (!user) {
			res.status(404).json({ message: 'Usuário não encontrado' });
		} else {
			// shortcut: saldo ainda é float em reais no Mongo; a conversão some na Fase 2 (centavos no Postgres).
			const result = applyRecharge(Math.round(user.balance * 100), reaisToCents(recharge));
			if (!result.ok && result.error === 'INVALID_BALANCE') {
				// Saldo corrompido é problema do dado, não do pedido: 500 sem detalhe para o Totem.
				console.error(`Saldo inválido no Usuário ${serialNumber}:`, user.balance);
				return res.status(500).json({ message: 'Erro ao realizar operação' });
			}
			if (!result.ok) {
				const message =
					result.error === 'ABOVE_LIMIT'
						? 'Valor acima do limite de recarga'
						: 'Valor de recarga inválido';
				return res.status(400).json({ message });
			}
			user.balance = result.balanceCents / 100;
			await user.save();
			return res.status(200).json({ data: user });
		}
	} catch (error) {
		res.status(500).send('Erro ao realizar operação: ' + error);
	}
});

export default router;
