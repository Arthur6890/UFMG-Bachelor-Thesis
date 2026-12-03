import { expect, type Page, test } from '@playwright/test';

// "R$ 1.234,56" → 123456. O Saldo de partida depende do que já rodou no banco de teste.
function toCents(text: string): number {
	return Number(text.replace(/\D/g, ''));
}

// Chaveiro do seed (Diego). Os testes rodam um de cada vez porque mexem no mesmo Saldo.
const CARD = 'fd:28:30:d5';

// Faz o papel do celular em /leitor: o mesmo POST que ele manda ao ler a Carteirinha.
async function readCard(page: Page, serialNumber: string) {
	await page.goto('/');
	// Antes de "pronto para leitura" a tela ainda não ouve o Leitor, e a leitura se perderia.
	await expect(page.getByRole('status')).toHaveText('pronto para leitura');
	const response = await page.request.post('/api/card-reads', { data: { serialNumber } });
	expect(response.status()).toBe(202);
}

async function balanceOnScreen(page: Page): Promise<number> {
	const balance = page.getByText(/^R\$/);
	await expect(balance).toBeVisible();
	return toCents(await balance.innerText());
}

test('fluxo crítico: leitura, Recarga, sucesso e finalizar', async ({ page }) => {
	await readCard(page, CARD);
	await expect(page).toHaveURL('/dados');
	const before = await balanceOnScreen(page);

	await page.getByRole('link', { name: 'fazer recarga' }).click();
	await expect(page).toHaveURL('/recarga');
	await page.getByLabel('Valor da Recarga em reais').fill('10,25');
	await page.getByRole('button', { name: 'confirmar' }).click();

	await expect(page).toHaveURL('/sucesso');
	await expect(page.getByText('Recarga Finalizada!')).toBeVisible();
	await expect(page.getByText(/R\$\s10,25/)).toBeVisible();

	// Em 1280x720 a logo da UFMG cobria este botão; o clique real prova que ele está acessível.
	await page.getByRole('button', { name: 'finalizar' }).click();
	await expect(page).toHaveURL('/');
	expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);

	await readCard(page, CARD);
	expect(await balanceOnScreen(page)).toBe(before + 1025);
});

test('Número de série inexistente mostra o erro e volta ao início', async ({ page }) => {
	await readCard(page, '999999');
	await expect(page).toHaveURL('/dados');
	// filter: o Next também tem um role=alert (anunciador de rotas).
	await expect(page.getByRole('alert').filter({ hasText: 'Usuário não encontrado' })).toBeVisible();
	// Tentar de novo não muda uma Carteirinha inexistente: só voltar ao início.
	await expect(page.getByRole('button', { name: 'tentar de novo' })).toHaveCount(0);

	await page.getByRole('link', { name: 'voltar ao início' }).click();
	await expect(page).toHaveURL('/');
	// Voltar ao início encerra a Sessão de atendimento: nada do Usuário fica no navegador do Totem.
	await expect.poll(() => page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
});

test('abrir /recarga sem Sessão de atendimento volta ao início', async ({ page }) => {
	await page.goto('/recarga');
	await expect(page).toHaveURL('/');
});

test('Recarga acima do limite fica na tela com a mensagem', async ({ page }) => {
	await readCard(page, CARD);
	await page.getByRole('link', { name: 'fazer recarga' }).click();
	await page.getByLabel('Valor da Recarga em reais').fill('600');
	await page.getByRole('button', { name: 'confirmar' }).click();

	await expect(
		page.getByRole('alert').filter({ hasText: 'Valor acima do limite de recarga' }),
	).toBeVisible();
	await expect(page).toHaveURL('/recarga');
});

test('sem NFC no navegador, o Leitor explica como abrir no celular', async ({ page }) => {
	await page.goto('/leitor');
	await page.getByRole('button', { name: 'iniciar leitura' }).click();
	await expect(page.getByRole('status')).toContainText('Chrome do Android');
});
