'use client';

import { useState } from 'react';
import { sendCardRead } from '@/app/utils/send-card-read';
import styles from '@/styles/leitor.module.scss';

// Web NFC (só Chrome no Android); o TypeScript ainda não tem os tipos.
type NdefReader = {
	scan(): Promise<void>;
	onreading: ((event: { serialNumber: string }) => void) | null;
	onreadingerror: (() => void) | null;
};
type NdefReaderConstructor = new () => NdefReader;

const UNSUPPORTED =
	'Este navegador não lê NFC. Abra http://localhost:3000/leitor no Chrome do Android, ligado ao computador pelo cabo USB.';

// O Leitor do Totem: o celular lê a Carteirinha e manda o Número de série para a tela do Totem.
export default function Leitor() {
	const [scanning, setScanning] = useState(false);
	const [message, setMessage] = useState('');

	const start = async () => {
		const Reader = (window as unknown as { NDEFReader?: NdefReaderConstructor }).NDEFReader;
		if (!Reader) {
			setMessage(UNSUPPORTED);
			return;
		}
		const reader = new Reader();
		reader.onreading = async ({ serialNumber }) => {
			const result = await sendCardRead(serialNumber);
			setMessage(result.ok ? 'Carteirinha enviada ao Totem.' : result.message);
		};
		reader.onreadingerror = () =>
			setMessage('Não foi possível ler a Carteirinha. Encoste de novo.');
		try {
			// Pede a permissão de NFC na primeira vez; precisa vir de um toque no botão.
			await reader.scan();
			setScanning(true);
			setMessage('Encoste a Carteirinha no celular.');
		} catch (error) {
			// NotAllowedError: permissão negada; o resto costuma ser o NFC desligado no celular.
			if (error instanceof DOMException && error.name !== 'NotAllowedError') {
				setMessage('Não foi possível usar o NFC. Ligue o NFC do celular e tente de novo.');
				return;
			}
			setMessage(
				'Sem permissão para usar o NFC. Libere nas configurações do site e tente de novo.',
			);
		}
	};

	return (
		<main className={styles.main}>
			<h1 className={styles.title}>Leitor do Totem</h1>
			{!scanning && (
				<button type="button" className={styles.start} onClick={start}>
					iniciar leitura
				</button>
			)}
			<p className={styles.message} role="status">
				{message}
			</p>
		</main>
	);
}
