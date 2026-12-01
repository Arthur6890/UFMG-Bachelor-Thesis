import { timingSafeEqual } from 'node:crypto';
import cors from 'cors';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env } from './env';
import usersRouter from './routes/users.routes';

const expectedKey = Buffer.from(env.TOTEM_API_KEY);

// Chave do Totem no cabeçalho Authorization: Bearer <chave> (ADR 0002).
const requireApiKey: RequestHandler = (req, res, next) => {
	const [scheme, token] = (req.get('authorization') ?? '').split(' ');
	const given = Buffer.from(token ?? '');
	// Comparação em tempo constante: o tempo de resposta não revela quantos caracteres acertaram.
	const valid =
		scheme === 'Bearer' &&
		given.length === expectedKey.length &&
		timingSafeEqual(given, expectedKey);
	if (!valid) {
		res.status(401).json({ message: 'Não autorizado' });
		return;
	}
	next();
};

// Erro de JSON malformado ou corpo grande vem do express.json com status; o resto é erro interno.
const errorHandler: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
	const status =
		typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined;
	if (status === 413) {
		res.status(413).json({ message: 'Requisição grande demais' });
		return;
	}
	if (status === 400) {
		res.status(400).json({ message: 'Requisição inválida' });
		return;
	}
	// O detalhe (stack, SQL) fica só no log do servidor, nunca na resposta.
	console.error('Erro não tratado:', error);
	res.status(500).json({ message: 'Erro interno. Tente de novo.' });
};

export function createApp() {
	const app = express();
	app.use(helmet());
	app.use(cors({ origin: env.ALLOWED_ORIGIN }));
	app.use(requireApiKey);
	app.use(
		rateLimit({
			windowMs: 60_000,
			limit: env.RATE_LIMIT_PER_MINUTE,
			standardHeaders: 'draft-8',
			legacyHeaders: false,
			// Toda chamada vem do servidor do Next com a mesma chave: o limite é do Totem inteiro (ADR 0002).
			keyGenerator: () => 'totem',
			handler: (_req, res) => {
				res.status(429).json({ message: 'Muitas requisições. Tente de novo em instantes.' });
			},
		}),
	);
	app.use(express.json({ limit: '1kb' }));
	app.use(usersRouter);
	app.use((_req, res) => {
		res.status(404).json({ message: 'Rota não encontrada' });
	});
	app.use(errorHandler);
	return app;
}
