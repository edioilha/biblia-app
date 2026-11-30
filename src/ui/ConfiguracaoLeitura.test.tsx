import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { Referencia, VersaoId } from '../dominio/biblia';
import { ConfiguracaoLeitura, Preferencias } from '../dominio/preferencias';
import { canon } from '../test/destaques';
import { renderizarApp } from '../test/renderizarApp';

const html = document.documentElement;
afterEach(() => {
  delete html.dataset['tema'];
  delete html.dataset['largura'];
  delete html.dataset['fonte'];
  delete html.dataset['folha'];
  delete html.dataset['paginas'];
  html.style.removeProperty('--escala-leitura');
  localStorage.clear();
});

describe('Configurar leitura — botão "Aa" (UC12)', () => {
  it('aumenta e diminui o texto dentro dos limites e salva', async () => {
    const user = userEvent.setup();
    const { prefs } = renderizarApp({ rota: '/ler/JHN/3' });

    await user.click(await screen.findByRole('button', { name: 'Aparência da leitura' }));
    const painel = screen.getByRole('group', { name: 'Aparência da leitura' });
    expect(within(painel).getByText('3 de 7')).toBeInTheDocument();

    await user.click(within(painel).getByRole('button', { name: 'Aumentar o texto' }));
    expect(within(painel).getByText('4 de 7')).toBeInTheDocument();
    await waitFor(() => expect(prefs.atual?.leitura.tamanhoFonte).toBe(4));
    await waitFor(() => expect(html.style.getPropertyValue('--escala-leitura')).toBe('1.12'));

    for (let i = 0; i < 3; i++) {
      await user.click(within(painel).getByRole('button', { name: 'Aumentar o texto' }));
    }
    expect(within(painel).getByRole('button', { name: 'Aumentar o texto' })).toBeDisabled();
    expect(within(painel).getByText('7 de 7')).toBeInTheDocument();
  });

  it('troca o tema do app inteiro e guarda para a próxima abertura', async () => {
    const user = userEvent.setup();
    const { prefs } = renderizarApp({ rota: '/ler/JHN/3' });

    await user.click(await screen.findByRole('button', { name: 'Aparência da leitura' }));
    await user.click(screen.getByRole('radio', { name: 'Escuro' }));

    await waitFor(() => expect(html.dataset['tema']).toBe('ESCURO'));
    expect(prefs.atual?.leitura.tema).toBe('ESCURO');
    expect(JSON.parse(localStorage.getItem('biblia-app:leitura') ?? '{}')).toEqual({
      tema: 'ESCURO',
      escala: 1,
      largura: 'ESTREITA',
      fonte: 'CLASSICA',
      folha: 'TEXTURA',
      paginas: 'UMA',
    });

    // Esc fecha e devolve o foco ao botão.
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Aparência da leitura' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Aparência da leitura' })).toHaveFocus();
  });

  it('troca a largura da página e guarda junto com o tema (BL-01)', async () => {
    const user = userEvent.setup();
    const { prefs } = renderizarApp({ rota: '/ler/JHN/3' });

    await user.click(await screen.findByRole('button', { name: 'Aparência da leitura' }));
    const largura = screen.getByRole('group', { name: 'Largura da página' });
    expect(within(largura).getByRole('radio', { name: 'Estreita' })).toBeChecked();
    await user.click(within(largura).getByRole('radio', { name: 'Larga' }));

    await waitFor(() => expect(html.dataset['largura']).toBe('LARGA'));
    expect(prefs.atual?.leitura.largura).toBe('LARGA');
    expect(prefs.atual?.leitura.tema).toBe('CLARO');
    expect(JSON.parse(localStorage.getItem('biblia-app:leitura') ?? '{}')).toMatchObject({
      largura: 'LARGA',
    });
  });

  it('troca a fonte e a folha da página e guarda (BL-02, BL-03)', async () => {
    const user = userEvent.setup();
    const { prefs } = renderizarApp({ rota: '/ler/JHN/3' });

    await user.click(await screen.findByRole('button', { name: 'Aparência da leitura' }));
    const fonte = screen.getByRole('group', { name: 'Fonte' });
    const folha = screen.getByRole('group', { name: 'Folha' });
    expect(within(fonte).getByRole('radio', { name: 'Clássica' })).toBeChecked();
    expect(within(folha).getByRole('radio', { name: 'Textura' })).toBeChecked();

    await user.click(within(fonte).getByRole('radio', { name: 'Legível' }));
    await waitFor(() => expect(html.dataset['fonte']).toBe('LEGIVEL'));
    await user.click(within(folha).getByRole('radio', { name: 'Pautada' }));
    await waitFor(() => expect(html.dataset['folha']).toBe('PAUTADO'));

    expect(prefs.atual?.leitura).toEqual(
      ConfiguracaoLeitura.criar('CLARO', 3, 'ESTREITA', 'LEGIVEL', 'PAUTADO'),
    );
    expect(JSON.parse(localStorage.getItem('biblia-app:leitura') ?? '{}')).toMatchObject({
      fonte: 'LEGIVEL',
      folha: 'PAUTADO',
    });
  });

  it('aplica a configuração salva ao abrir o app', async () => {
    renderizarApp({
      rota: '/estudos',
      preferencias: Preferencias.criar(
        VersaoId.de('BLIVRE'),
        Referencia.parse('Jo 3', canon),
        ConfiguracaoLeitura.criar('SEPIA', 2, 'MEDIA', 'MODERNA', 'ENVELHECIDO'),
      ),
    });
    await waitFor(() => expect(html.dataset['tema']).toBe('SEPIA'));
    expect(html.style.getPropertyValue('--escala-leitura')).toBe('0.9');
    expect(html.dataset['largura']).toBe('MEDIA');
    expect(html.dataset['fonte']).toBe('MODERNA');
    expect(html.dataset['folha']).toBe('ENVELHECIDO');
  });

  it('troca para duas páginas (livro aberto) e guarda; a largura some (BL-04)', async () => {
    const user = userEvent.setup();
    const { prefs } = renderizarApp({ rota: '/ler/JHN/3' });

    await user.click(await screen.findByRole('button', { name: 'Aparência da leitura' }));
    const paginas = screen.getByRole('group', { name: 'Páginas' });
    expect(within(paginas).getByRole('radio', { name: 'Uma' })).toBeChecked();
    expect(screen.getByRole('group', { name: 'Largura da página' })).not.toHaveClass(
      'largo:hidden',
    );
    await user.click(within(paginas).getByRole('radio', { name: 'Duas' }));

    await waitFor(() => expect(html.dataset['paginas']).toBe('DUAS'));
    expect(prefs.atual?.leitura.paginas).toBe('DUAS');
    expect(screen.getByRole('group', { name: 'Largura da página' })).toHaveClass('largo:hidden');
  });
});
