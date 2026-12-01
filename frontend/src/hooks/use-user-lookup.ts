import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User } from '@/interface/user';
import { fetchUser } from '@/app/utils/fetch-user';

type LookupState =
	| { status: 'loading' }
	| { status: 'loaded'; user: User['data'] }
	| { status: 'error'; message: string; retryable: boolean };

// Busca o Usuário da Sessão de atendimento. O Número de série vem do sessionStorage, nunca da URL (é dado pessoal).
export function useUserLookup() {
	const router = useRouter();
	const [state, setState] = useState<LookupState>({ status: 'loading' });
	const [attempt, setAttempt] = useState(0);

	useEffect(() => {
		const serialNumber = sessionStorage.getItem('serialNumber');
		if (!serialNumber) {
			router.replace('/');
			return;
		}
		let cancelled = false;
		fetchUser(serialNumber).then((result) => {
			if (cancelled) return;
			if (result.ok) {
				// A tela de Recarga lê o Usuário daqui.
				localStorage.setItem('userData', JSON.stringify({ data: result.user }));
				setState({ status: 'loaded', user: result.user });
			} else {
				setState({ status: 'error', message: result.message, retryable: result.retryable });
			}
		});
		return () => {
			cancelled = true;
		};
	}, [attempt, router]);

	const retry = () => {
		setState({ status: 'loading' });
		setAttempt((n) => n + 1);
	};

	return { ...state, retry };
}
