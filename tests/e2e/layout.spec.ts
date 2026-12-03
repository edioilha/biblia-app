import { expect, test } from '@playwright/test';

// RNF03 — nenhuma tela pode ficar mais larga que a janela (no celular, a navegação vai
// para a tab bar inferior). A largura mínima suportada ainda será definida (BL-10).
for (const [nome, rota] of [
  ['Leitura', './#/ler/JHN/3'],
  ['Busca', './#/buscar?q=luz'],
  ['Planos', './#/planos'],
  ['Meus Estudos', './#/estudos'],
  ['Versões', './#/versoes'],
] as const) {
  test(`${nome}: sem rolagem horizontal da página`, { tag: '@navegadores' }, async ({ page }) => {
    await page.goto(rota);
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.locator('main')).toBeVisible();
    const { largura, janela } = await page.evaluate(() => ({
      largura: document.documentElement.scrollWidth,
      janela: window.innerWidth,
    }));
    expect(largura).toBeLessThanOrEqual(janela);
  });
}

// BL-10 — as quatro abas de Meus Estudos cabem na linha, sem rolar para o lado.
test('Meus Estudos: as abas cabem sem rolagem', { tag: '@navegadores' }, async ({ page }) => {
  await page.goto('./#/estudos');
  const abas = page.getByRole('tablist', { name: 'Meus Estudos' });
  await expect(abas.getByRole('tab')).toHaveCount(4, { timeout: 30_000 });
  const { conteudo, visivel } = await abas.evaluate((el) => ({
    conteudo: el.scrollWidth,
    visivel: el.clientWidth,
  }));
  expect(conteudo).toBeLessThanOrEqual(visivel);
});
