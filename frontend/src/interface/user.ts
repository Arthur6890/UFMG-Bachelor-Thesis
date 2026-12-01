export interface User {
	data: {
		serialNumber: string;
		name: string;
		surname: string;
		balanceCents: number;
		profilePhotoUrl: string | null;
	};
}
