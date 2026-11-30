import { User } from '@/interface/user';
import { useMemo } from 'react';
import { useLocalStorageItem } from './use-local-storage-item';

const useUserData = () => {
	const data = useLocalStorageItem('userData');
	return useMemo<User | null>(() => (data ? JSON.parse(data) : null), [data]);
};

export default useUserData;
