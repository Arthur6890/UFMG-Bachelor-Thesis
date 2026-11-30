'use client';

import { NextPage } from 'next';
import Image from 'next/image';
import { Inter } from 'next/font/google';
import Spacer from '@/components/spacer';
import ThinkingEmoji from 'public/images/pensando.gif';
import { useState } from 'react';
import styles from '@/styles/recarga.module.scss';
import { useRouter } from 'next/navigation';
import useUserData from '@/hooks/use-user-data';
import { submitRecharge } from '../utils/submit-recharge';

const inter = Inter({ subsets: ['latin'] });

const Recarga: NextPage = () => {
	const router = useRouter();
	const [valueToRecharge, setValueToRecharge] = useState('0');
	const [error, setError] = useState<string | null>(null);

	const handleRecharge = async (serialNumber: string, value: string) => {
		const result = await submitRecharge(serialNumber, value);
		if (!result.ok) {
			setError(result.message);
			return;
		}
		// Normaliza a vírgula: /sucesso lê o valor com parseFloat.
		localStorage.setItem('userRecharge', JSON.stringify(value.replace(',', '.')));
		router.push('/sucesso');
	};

	const userData = useUserData();
	if (!userData) {
		return <div>Carregando dados...</div>;
	}

	return (
		<div className={`${inter.className} ${styles.main}`}>
			<div className={styles.wrapper}>
				<Spacer height="60px" />
				<h2 className={styles.title}>Quanto você deseja recarregar?</h2>
				<Spacer height="34px" />
				<Image src={ThinkingEmoji} alt="Gif de Emoji pensando" className={styles.gifImage} />
				<Spacer height="65px" />
				<input
					type="text"
					value={valueToRecharge}
					onChange={(e) => {
						setValueToRecharge(e.target.value);
						setError(null);
					}}
					placeholder="R$ 0,00"
					className={styles.input}
				/>
				{/* shortcut: aviso sem estilo; o visual e os demais erros (404, rede) são da Fase 4. */}
				{error && <p role="alert">{error}</p>}
				<Spacer height="133px" />
				<button
					className={styles.confirm}
					onClick={() => handleRecharge(userData.data.serialNumber, valueToRecharge)}
				>
					confirmar
				</button>
			</div>
		</div>
	);
};

export default Recarga;
