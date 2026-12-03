// page.evaluate roda no navegador: tipos do DOM só neste arquivo.
/// <reference lib="dom" />
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tituloCapitulo = (page: Page) => page.getByRole('heading', { level: 1 });
const numero = (page: Page, n: number) =>
  page.getByRole('button', { name: new RegExp(`^Versículo ${n}(,|$)`) });
const barraVersiculo = (page: Page) => page.getByRole('region', { name: /^Ações do versículo/ });
const botaoPainel = (page: Page) => page.getByRole('button', { name: 'Estudos do capítulo' });
const painel = (page: Page) => page.getByRole('complementary', { name: 'Estudos do capítulo' });

async function favoritar(page: Page, versiculo: number) {
  await numero(page, versiculo).click();
  await barraVersiculo(page).getByRole('button', { name: 'Favoritar' }).click();
  await expect(barraVersiculo(page)).toBeHidden();
}

test.describe('Estudos do capítulo (BL-04)', { tag: '@navegadores' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('./#/ler/JHN/3');
    await expect(tituloCapitulo(page)).toContainText('João', { timeout: 30_000 });
  });

  test('em tela larga, fica ao lado da página e não a cobre', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await favoritar(page, 16);
    await botaoPainel(page).click();
    await expect(painel(page).getByRole('region', { name: 'Favoritos (1)' })).toContainText(
      'Jo 3:16',
    );

    const pagina = await page.locator('article.pagina-papel').boundingBox();
    const lado = await painel(page).boundingBox();
    expect(pagina && lado && pagina.x + pagina.width <= lado.x).toBe(true);
    const proximo = await page.getByRole('button', { name: /^Próximo capítulo/ }).boundingBox();
    expect(proximo && lado && proximo.x + proximo.width <= lado.x).toBe(true);

    // Item leva ao versículo; o painel continua aberto.
    await painel(page).getByRole('button', { name: 'Jo 3:16' }).click();
    await expect(numero(page, 16)).toBeFocused();
    await expect(page).toHaveURL(/#\/ler\/JHN\/3\/16$/u);
    await expect(painel(page)).toBeVisible();

    const { largura, janela } = await page.evaluate(() => ({
      largura: document.documentElement.scrollWidth,
      janela: window.innerWidth,
    }));
    expect(largura).toBeLessThanOrEqual(janela);

    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(resultado.violations).toEqual([]);
  });

  test('em tela estreita, abre como gaveta e fecha ao ir ao versículo', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await favoritar(page, 16);
    await botaoPainel(page).click();
    await expect(painel(page)).toBeVisible();

    const gaveta = await painel(page).boundingBox();
    const tabBar = await page.getByRole('navigation', { name: 'Principal' }).boundingBox();
    expect(gaveta && tabBar && gaveta.y + gaveta.height <= tabBar.y + 1).toBe(true);

    const { largura, janela } = await page.evaluate(() => ({
      largura: document.documentElement.scrollWidth,
      janela: window.innerWidth,
    }));
    expect(largura).toBeLessThanOrEqual(janela);

    await painel(page).getByRole('button', { name: 'Jo 3:16' }).click();
    await expect(painel(page)).toBeHidden();
    await expect(numero(page, 16)).toBeFocused();
  });
});
