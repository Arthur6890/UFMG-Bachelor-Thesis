'use client';

import { NextPage } from 'next';
import Greetings from '@/components/greetings';
import Spacer from '@/components/spacer';
import { Inter } from 'next/font/google';
import { ButtonComponent } from '@/components/button';
import useUserData from '@/hooks/use-user-data';
import styles from '@/styles/dados.module.scss';
import { capitalizeString } from '../utils/capitalize-string';
import { formatBalanceValue } from '../utils/format-balance-value';
import { getInitials } from '../utils/get-initials';

const inter = Inter({ subsets: ['latin'] });

const Dados: NextPage = () => {
	const userData = useUserData();
	if (!userData) {
		return <div>Carregando dados...</div>;
	}

	return (
		<main className={`${inter.className} ${styles.main}`}>
			<div className={styles.wrapper}>
				<div className={styles.header}>
					<div className={styles.greetings}>
						<Spacer height="33px" />
						<Greetings />
						<h2 className={`${inter.className} ${styles.name}`}>
							{`${capitalizeString(userData.data.name)}!`}
						</h2>
					</div>
					<div className={styles.profileFotoDiv}>
						{userData.data.profilePhotoUrl ? (
							<img
								src={userData.data.profilePhotoUrl}
								alt={`foto de perfil de ${capitalizeString(userData.data.name)}`}
								className={styles.profileFoto}
							/>
						) : (
							<div
								className={styles.initials}
								role="img"
								aria-label={`iniciais de ${capitalizeString(userData.data.name)}`}
							>
								{getInitials(userData.data.name, userData.data.surname)}
							</div>
						)}
					</div>
				</div>
				<div className={styles.balance}>
					<Spacer height="140px" />
					<h2 className={styles.balanceInfo}>seu saldo atual é:</h2>
					<Spacer height="34px" />
					<h2 className={styles.balanceNumbers}>
						{`${formatBalanceValue(userData.data.balanceCents)}`}
					</h2>
				</div>
				<Spacer height="182px" />
				<ButtonComponent lineHeight="30px" fontSize="25px" href="/recarga" text="fazer recarga" />
			</div>
		</main>
	);
};

export default Dados;
