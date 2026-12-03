// page.evaluate roda no navegador: tipos do DOM só neste arquivo.
/// <reference lib="dom" />
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const tituloCapitulo = (page: Page) => page.getByRole('heading', { level: 1 });
const livro = (page: Page) => page.locator('article.livro-aberto');
const indicador = (page: Page) => page.getByText(/^Páginas? \d/u);
const colunas = (page: Page) => page.locator('.colunas-livro');

async function escolherDuasPaginas(page: Page) {
  await page.getByRole('button', { name: 'Aparência da leitura' }).click();
  await page.getByRole('group', { name: 'Páginas' }).getByText('Duas', { exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(livro(page)).toBeVisible();
}

/** O elemento aparece dentro da área visível das colunas (no par de páginas aberto). */
async function visivelNoLivro(page: Page, seletor: string) {
  const area = await colunas(page).boundingBox();
  const alvo = await page.locator(`${seletor} button`).first().boundingBox();
  if (!area || !alvo) return false;
  const centro = alvo.x + alvo.width / 2;
  return centro >= area.x && centro <= area.x + area.width;
}

test.describe('Livro aberto (BL-04)', { tag: '@navegadores' }, () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('./#/ler/JHN/3');
    await expect(tituloCapitulo(page)).toContainText('João', { timeout: 30_000 });
  });

  test('folheia com setas e teclado e passa de capítulo no fim', async ({ page }) => {
    await escolherDuasPaginas(page);
    await expect(indicador(page)).toHaveText(/^Páginas 1–2 de \d+$/u);
    const total = Number((await indicador(page).textContent())?.match(/de (\d+)/u)?.[1]);
    expect(total).toBeGreaterThan(2);
    expect(await visivelNoLivro(page, '#v1')).toBe(true);

    await page.getByRole('button', { name: 'Próximas páginas' }).click();
    await expect(indicador(page)).toHaveText(/^Páginas 3–4 de/u);
    expect(await visivelNoLivro(page, '#v1')).toBe(false);
    await page.keyboard.press('ArrowLeft');
    await expect(indicador(page)).toHaveText(/^Páginas 1–2 de/u);

    // Até o último par: a seta passa a ser do capítulo.
    const pares = Math.ceil(total / 2);
    for (let i = 1; i < pares; i++) await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('button', { name: /^Próximo capítulo/u })).toBeVisible();
    expect(await visivelNoLivro(page, '#v36')).toBe(true);
    await page.keyboard.press('ArrowRight');
    await expect(tituloCapitulo(page)).toContainText('4');
    await expect(indicador(page)).toHaveText(/^Páginas 1–2 de/u);

    // Voltar folheando abre o capítulo anterior no último par.
    await page.keyboard.press('ArrowLeft');
    await expect(tituloCapitulo(page)).toContainText('3');
    await expect(indicador(page)).toHaveText(new RegExp(`^Páginas? ${2 * pares - 1}`, 'u'));

    const { largura, janela } = await page.evaluate(() => ({
      largura: document.documentElement.scrollWidth,
      janela: window.innerWidth,
    }));
    expect(largura).toBeLessThanOrEqual(janela);
    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(resultado.violations).toEqual([]);
  });

  test('abre no par do versículo pedido e segue o foco do teclado', async ({ page }) => {
    await escolherDuasPaginas(page);
    await page.goto('./#/ler/JHN/3/30');
    await expect(page.locator('#v30')).toBeAttached();
    await expect.poll(() => visivelNoLivro(page, '#v30')).toBe(true);
    await expect(indicador(page)).not.toHaveText(/^Páginas 1–2/u);

    await page.getByRole('button', { name: /^Versículo 2(,|$)/u }).focus();
    await expect.poll(() => visivelNoLivro(page, '#v2')).toBe(true);
    await expect(indicador(page)).toHaveText(/^Páginas 1–2/u);
  });

  test('com o painel ao lado e pouco espaço, volta a uma página', async ({ page }) => {
    await escolherDuasPaginas(page);
    await page.getByRole('button', { name: 'Estudos do capítulo' }).click();
    await expect(livro(page)).toHaveCount(0);
    await expect(page.locator('article.pagina-papel')).toBeVisible();
    await page.getByRole('button', { name: 'Estudos do capítulo' }).click();
    await expect(livro(page)).toBeVisible();

    await page.setViewportSize({ width: 1600, height: 900 });
    await page.getByRole('button', { name: 'Estudos do capítulo' }).click();
    await expect(livro(page)).toBeVisible();
  });

  test('com espaço, cada folha tem a largura de uma página única, na largura escolhida', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    const largura = (seletor: string) =>
      page
        .locator(seletor)
        .first()
        .evaluate((el) => el.getBoundingClientRect().width);

    for (const [opcao, valor] of [
      ['Estreita', 'ESTREITA'],
      ['Média', 'MEDIA'],
    ] as const) {
      await page.getByRole('button', { name: 'Aparência da leitura' }).click();
      await page.getByRole('group', { name: 'Páginas' }).getByText('Uma', { exact: true }).click();
      await page
        .getByRole('group', { name: 'Largura da página' })
        .getByText(opcao, { exact: true })
        .click();
      await page.keyboard.press('Escape');
      await expect(page.locator('html')).toHaveAttribute('data-largura', valor);
      const pagina = await largura('article.pagina-papel');

      await escolherDuasPaginas(page);
      await expect.poll(() => largura('.folha-livro')).toBeCloseTo(pagina, 0);
      const { largura: total, janela } = await page.evaluate(() => ({
        largura: document.documentElement.scrollWidth,
        janela: window.innerWidth,
      }));
      expect(total).toBeLessThanOrEqual(janela);
    }
  });

  test('em tela estreita, a leitura continua em uma página', async ({ page }) => {
    await escolherDuasPaginas(page);
    await page.setViewportSize({ width: 1000, height: 800 });
    await expect(livro(page)).toHaveCount(0);
    await expect(page.locator('article.pagina-papel')).toBeVisible();
  });
});
