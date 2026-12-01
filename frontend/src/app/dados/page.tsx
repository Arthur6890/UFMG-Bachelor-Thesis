'use client';

import { NextPage } from 'next';
import Greetings from '@/components/greetings';
import Spacer from '@/components/spacer';
import { Inter } from 'next/font/google';
import { ButtonComponent } from '@/components/button';
import { ErrorMessage } from '@/components/error-message';
import { useUserLookup } from '@/hooks/use-user-lookup';
import styles from '@/styles/dados.module.scss';
import { capitalizeString } from '../utils/capitalize-string';
import { formatBalanceValue } from '../utils/format-balance-value';
import { getInitials } from '../utils/get-initials';

const inter = Inter({ subsets: ['latin'] });

const Dados: NextPage = () => {
	const lookup = useUserLookup();
	if (lookup.status !== 'loaded') {
		return (
			<main className={`${inter.className} ${styles.main}`}>
				<div className={styles.wrapper}>
					{lookup.status === 'loading' ? (
						<p className={styles.status} role="status">
							Carregando seus dados...
						</p>
					) : (
						<ErrorMessage
							message={lookup.message}
							onRetry={lookup.retryable ? lookup.retry : undefined}
						/>
					)}
				</div>
			</main>
		);
	}
	const user = lookup.user;

	return (
		<main className={`${inter.className} ${styles.main}`}>
			<div className={styles.wrapper}>
				<div className={styles.header}>
					<div className={styles.greetings}>
						<Spacer height="33px" />
						<Greetings />
						<h2 className={`${inter.className} ${styles.name}`}>
							{`${capitalizeString(user.name)}!`}
						</h2>
					</div>
					<div className={styles.profileFotoDiv}>
						{user.profilePhotoUrl ? (
							<img
								src={user.profilePhotoUrl}
								alt={`foto de perfil de ${capitalizeString(user.name)}`}
								className={styles.profileFoto}
							/>
						) : (
							<div
								className={styles.initials}
								role="img"
								aria-label={`iniciais de ${capitalizeString(user.name)}`}
							>
								{getInitials(user.name, user.surname)}
							</div>
						)}
					</div>
				</div>
				<div className={styles.balance}>
					<Spacer height="140px" />
					<h2 className={styles.balanceInfo}>seu saldo atual é:</h2>
					<Spacer height="34px" />
					<h2 className={styles.balanceNumbers}>{`${formatBalanceValue(user.balanceCents)}`}</h2>
				</div>
				<Spacer height="182px" />
				<ButtonComponent lineHeight="30px" fontSize="25px" href="/recarga" text="fazer recarga" />
			</div>
		</main>
	);
};

export default Dados;
