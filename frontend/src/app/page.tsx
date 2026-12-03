'use client';

import Image from 'next/image';
import { Inter } from 'next/font/google';
import EviteFilas from 'public/images/eviteFilas.png';
import ReacregueAqui from 'public/images/recarregueAqui.png';
import IconeTCC from 'public/images/icon.png';
import Spacer from '@/components/spacer';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useCardReader } from '@/hooks/use-card-reader';
import styles from '@/styles/home.module.scss';

const inter = Inter({ subsets: ['latin'] });

export default function Home() {
	const router = useRouter();

	// Chegar ao início (por "finalizar", "voltar ao início" ou abandono) encerra a Sessão de atendimento.
	useEffect(() => {
		localStorage.clear();
		sessionStorage.clear();
	}, []);

	// A Carteirinha encostada no Leitor (o celular, em /leitor) chega aqui e abre a Sessão de atendimento.
	const readerConnected = useCardReader((serialNumber) => {
		// sessionStorage, não a URL: o Número de série é dado pessoal e não deve ficar no histórico do Totem.
		sessionStorage.setItem('serialNumber', serialNumber);
		router.push('/dados');
	});

	return (
		<main className={`${inter.className} ${styles.main}`}>
			<Image src={EviteFilas} alt="Evite Filas!" className={styles.title} />
			<Image
				src={ReacregueAqui}
				alt="Recarregue sua carteirinha aqui!"
				className={styles.subtitle}
			/>
			<Image src={IconeTCC} alt="" className={styles.icon} />
			<Spacer height="20px" />
			<p className={styles.instruction}>aproxime sua carteirinha do sensor</p>
			<p className={styles.readerStatus} role="status">
				{readerConnected ? 'pronto para leitura' : 'conectando...'}
			</p>
		</main>
	);
}
