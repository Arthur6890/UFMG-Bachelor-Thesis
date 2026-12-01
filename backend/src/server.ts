import { createApp } from './app';
import { env } from './env';

createApp().listen(env.PORT, () => {
	console.info(`API rodando na porta ${env.PORT}`);
});
