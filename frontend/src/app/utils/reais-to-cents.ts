// Só dígitos, com até 2 casas decimais separadas por vírgula ou ponto ("25", "25,50", "0.29").
const REAIS_FORMAT = /^\d+([.,]\d{1,2})?$/;

// Converte o que o Usuário digitou em centavos inteiros; NaN para formato inválido.
export function reaisToCents(reais: string): number {
	if (!REAIS_FORMAT.test(reais)) {
		return NaN;
	}
	// Com no máximo 2 casas, Math.round só corrige o erro de ponto flutuante (0.29 * 100 = 28.999...).
	return Math.round(Number(reais.replace(',', '.')) * 100);
}
