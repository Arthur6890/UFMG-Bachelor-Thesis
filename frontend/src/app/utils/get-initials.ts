// Substitui a foto de perfil quando o Usuário não tem uma.
export function getInitials(name: string, surname: string): string {
	return `${name.trim().charAt(0)}${surname.trim().charAt(0)}`.toUpperCase();
}
