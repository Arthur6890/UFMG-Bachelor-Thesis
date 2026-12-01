import { expect, type Page, test } from '@playwright/test';

// "R$ 1.234,56" → 123456. O Saldo de partida depende do que já rodou no banco de teste.
function toCents(text: string): number {
	return Number(text.replace(/\D/g, ''));
}

async function searchCard(page: Page, serialNumber: string) {
	await page.goto('/');
	await page.getByLabel('Número de série da Carteirinha (leitura NFC simulada)').fill(serialNumber);
	await page.getByRole('button', { name: 'Buscar' }).click();
}

async function balanceOnScreen(page: Page): Promise<number> {
	const balance = page.getByText(/^R\$/);
	await expect(balance).toBeVisible();
	return toCents(await balance.innerText());
}

test('fluxo crítico: busca, Recarga, sucesso e finalizar', async ({ page }) => {
	await searchCard(page, '1');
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

	await searchCard(page, '1');
	expect(await balanceOnScreen(page)).toBe(before + 1025);
});

test('Número de série inexistente mostra o erro e volta ao início', async ({ page }) => {
	await searchCard(page, '999999');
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
	await searchCard(page, '1');
	await page.getByRole('link', { name: 'fazer recarga' }).click();
	await page.getByLabel('Valor da Recarga em reais').fill('600');
	await page.getByRole('button', { name: 'confirmar' }).click();

	await expect(
		page.getByRole('alert').filter({ hasText: 'Valor acima do limite de recarga' }),
	).toBeVisible();
	await expect(page).toHaveURL('/recarga');
});
