import Link from 'next/link';
import styles from './styles.module.scss';

type Props = {
	message: string;
	// Sem onRetry, o erro não muda tentando de novo (ex.: Carteirinha inexistente): só "voltar ao início".
	onRetry?: () => void;
};

export function ErrorMessage({ message, onRetry }: Props) {
	return (
		<div className={styles.main} role="alert">
			<p className={styles.message}>{message}</p>
			{onRetry && (
				<button type="button" className={styles.button} onClick={onRetry}>
					tentar de novo
				</button>
			)}
			<Link href="/" className={styles.button}>
				voltar ao início
			</Link>
		</div>
	);
}
