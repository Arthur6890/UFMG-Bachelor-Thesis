'use client';

import Image from 'next/image';
import { Inter } from 'next/font/google';
import EviteFilas from 'public/images/eviteFilas.png';
import ReacregueAqui from 'public/images/recarregueAqui.png';
import IconeTCC from 'public/images/icon.png';
import Spacer from '@/components/spacer';
import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from '@/styles/home.module.scss';

const inter = Inter({ subsets: ['latin'] });

export default function Home() {
	const router = useRouter();
	const [serialNumber, setSerialNumber] = useState('');

	// Chegar ao início (por "finalizar", "voltar ao início" ou abandono) encerra a Sessão de atendimento.
	useEffect(() => {
		localStorage.clear();
		sessionStorage.clear();
	}, []);

	// Simula a leitura NFC: guarda o Número de série da sessão e deixa a busca para /dados.
	const handleSearch = (event: FormEvent) => {
		event.preventDefault();
		const serial = serialNumber.trim();
		if (!serial) return;
		// sessionStorage, não a URL: o Número de série é dado pessoal e não deve ficar no histórico do Totem.
		sessionStorage.setItem('serialNumber', serial);
		router.push('/dados');
	};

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
			<form onSubmit={handleSearch} className={styles.simulatedReader}>
				<input
					type="text"
					value={serialNumber}
					onChange={(e) => setSerialNumber(e.target.value)}
					placeholder="Número de série"
					aria-label="Número de série da Carteirinha (leitura NFC simulada)"
				/>
				<button type="submit" disabled={!serialNumber.trim()}>
					Buscar
				</button>
			</form>
		</main>
	);
}
