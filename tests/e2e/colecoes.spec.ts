import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const numero = (page: Page, n: number) =>
  page.getByRole('button', { name: new RegExp(`^Versículo ${n}(,|$)`) });
const dialogo = (page: Page, nome: string) => page.getByRole('dialog', { name: nome });

test.describe('Coleções (UC14)', () => {
  test('cria pela leitura, adiciona pela coleção e abre o texto', async ({ page }) => {
    await page.goto('./#/ler/PSA/34');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Salmos', {
      timeout: 30_000,
    });

    await numero(page, 9).click();
    await page
      .getByRole('region', { name: /^Ações do versículo/ })
      .getByRole('button', { name: 'Adicionar à coleção' })
      .click();
    const escolher = dialogo(page, 'Adicionar à coleção');
    await escolher.getByRole('textbox', { name: 'Nova coleção' }).fill('Fé');
    await escolher.getByRole('button', { name: 'Criar' }).click();
    await expect(escolher.getByRole('checkbox', { name: /Fé/ })).toBeChecked();
    await escolher.getByRole('button', { name: 'Concluir' }).click();
    await expect(escolher).toBeHidden();

    await page.goto('./#/estudos?aba=colecoes');
    await page.getByRole('link', { name: /Fé/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Fé' })).toBeVisible();

    await page.getByRole('button', { name: '+ Adicionar texto' }).click();
    const adicionar = dialogo(page, 'Adicionar texto');
    await adicionar.getByRole('combobox', { name: 'Livro' }).selectOption({ label: 'João' });
    await expect(adicionar.getByRole('combobox', { name: 'Do versículo' })).toBeEnabled();
    await adicionar.getByRole('combobox', { name: 'Até o' }).selectOption('2');
    await adicionar.getByRole('button', { name: 'Adicionar' }).click();
    await expect(adicionar.getByRole('status')).toHaveText('João 1:1–2 adicionado.');

    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(resultado.violations).toEqual([]);

    await adicionar.getByRole('button', { name: 'Concluir' }).click();
    const itens = page.getByRole('list', { name: 'Textos de Fé' }).getByRole('link');
    await expect(itens).toHaveCount(2);
    await expect(itens.nth(0)).toContainText('Salmos 34:9');
    await expect(itens.nth(1)).toContainText('João 1:1–2');

    // RF10.7 — aberta pela coleção: passagem realçada, faixa com Anterior/Próximo.
    await itens.nth(1).click();
    await expect(page).toHaveURL(/#\/ler\/JHN\/1\/1\?colecao=.+&p=JHN\.1\.1-2$/);
    const faixa = page.getByRole('navigation', { name: 'Coleção' });
    await expect(faixa).toContainText('João 1:1–2 · 2 de 2');
    await expect(page.locator('#v1')).toHaveClass(/versiculo-foco/);
    await expect(page.locator('#v2')).toHaveClass(/versiculo-foco/);
    await expect(page.locator('#v3')).not.toHaveClass(/versiculo-foco/);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(axe.violations).toEqual([]);

    await faixa.getByRole('link', { name: 'Anterior: Salmos 34:9' }).click();
    await expect(page).toHaveURL(/#\/ler\/PSA\/34\/9\?colecao=/);
    await expect(faixa).toContainText('Salmos 34:9 · 1 de 2');

    await faixa.getByRole('link', { name: 'Sair da coleção' }).click();
    await expect(page).toHaveURL(/#\/ler\/PSA\/34\/9$/);
    await expect(faixa).toBeHidden();
  });
});
