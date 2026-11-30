import mongoose from 'mongoose';

mongoose
	.connect('mongodb://127.0.0.1/Monografia')
	.then(() => {
		console.info('Connected to the Monografia database');
	})
	.catch((error: unknown) => {
		console.error('Error connecting to the Monografia database:', error);
	});
