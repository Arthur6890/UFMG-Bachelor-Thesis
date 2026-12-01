// A API manda centavos inteiros; reais só existem na hora de exibir.
export function formatBalanceValue(cents: number) {
	return (cents / 100).toLocaleString('pt-BR', {
		style: 'currency',
		currency: 'BRL',
		minimumFractionDigits: 2,
	});
}
