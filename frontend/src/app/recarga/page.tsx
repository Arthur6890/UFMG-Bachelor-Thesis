'use client';

import { NextPage } from 'next';
import Image from 'next/image';
import { Inter } from 'next/font/google';
import Spacer from '@/components/spacer';
import ThinkingEmoji from 'public/images/pensando.gif';
import { useEffect, useState } from 'react';
import styles from '@/styles/recarga.module.scss';
import { useRouter } from 'next/navigation';
import useUserData from '@/hooks/use-user-data';
import { ErrorMessage } from '@/components/error-message';
import { submitRecharge } from '../utils/submit-recharge';

const inter = Inter({ subsets: ['latin'] });

const Recarga: NextPage = () => {
	const router = useRouter();
	const [valueToRecharge, setValueToRecharge] = useState('0');
	const [error, setError] = useState<{ message: string; retryable: boolean } | null>(null);
	// Trava o botão durante o envio: um clique duplo faria duas Recargas.
	const [submitting, setSubmitting] = useState(false);

	const handleRecharge = async (serialNumber: string, value: string) => {
		setSubmitting(true);
		setError(null);
		const result = await submitRecharge(serialNumber, value);
		if (!result.ok) {
			setError({ message: result.message, retryable: result.retryable });
			setSubmitting(false);
			return;
		}
		// Normaliza a vírgula: /sucesso lê o valor com parseFloat.
		localStorage.setItem('userRecharge', JSON.stringify(value.replace(',', '.')));
		router.push('/sucesso');
	};

	// Sem Usuário na sessão (aberta direto ou depois de finalizar), não há o que recarregar: volta ao início.
	useEffect(() => {
		if (!localStorage.getItem('userData')) router.replace('/');
	}, [router]);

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
					aria-label="Valor da Recarga em reais"
					className={styles.input}
				/>
				{error && (
					<ErrorMessage
						message={error.message}
						onRetry={
							error.retryable
								? () => handleRecharge(userData.data.serialNumber, valueToRecharge)
								: undefined
						}
					/>
				)}
				<Spacer height={error ? '24px' : '133px'} />
				<button
					className={styles.confirm}
					disabled={submitting}
					onClick={() => handleRecharge(userData.data.serialNumber, valueToRecharge)}
				>
					{submitting ? 'enviando...' : 'confirmar'}
				</button>
			</div>
		</div>
	);
};

export default Recarga;
