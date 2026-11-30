import express from 'express';
import sectionRoutes from './routes/user.routes';
import cors from 'cors';
import './db';
import { env } from './env';

const app = express();
const PORT = env.PORT;

app.use((req, res, next) => {
	res.header('Access-Control-Allow-Origin', '*');
	res.header('Access-Control-Allow-Methods', 'GET, POST');
	res.header('Access-Control-Allow-Headers', 'X-PINGOTHER, Content-Type, Authorization');
	app.use(cors());
	next();
});

app.use('/', sectionRoutes);

app.listen(PORT, () => {
	console.info(`Servidor rodando na porta ${PORT}`);
});
