import { useMemo } from 'react';
import { useLocalStorageItem } from './use-local-storage-item';

const useUserRecharge = () => {
	const data = useLocalStorageItem('userRecharge');
	return useMemo<string>(() => (data ? JSON.parse(data) : ''), [data]);
};

export default useUserRecharge;
