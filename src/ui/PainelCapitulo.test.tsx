import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { destaque } from '../test/destaques';
import { DestaquesEmMemoria } from '../test/fakes';
import { renderizarApp } from '../test/renderizarApp';

// Textos sintéticos: "JHN 3:<n>" (fakes.livroSintetico).
const titulo = () => screen.findByRole('heading', { level: 1 });
const botaoPainel = () => screen.getByRole('button', { name: 'Estudos do capítulo' });
const painel = () => screen.getByRole('complementary', { name: 'Estudos do capítulo' });
const numero = (n: number) => screen.getByRole('button', { name: new RegExp(`^Versículo ${n}`) });
const barraVersiculo = () => screen.getByRole('region', { name: /^Ações do versículo/ });
const editor = () => screen.getByRole('dialog');

describe('Estudos do capítulo (BL-04)', () => {
  it('abre e fecha pelo botão, com foco no título e de volta no botão', async () => {
    const user = userEvent.setup();
    renderizarApp({ rota: '/ler/JHN/3' });
    await titulo();

    expect(botaoPainel()).toHaveAttribute('aria-expanded', 'false');
    await user.click(botaoPainel());
    expect(botaoPainel()).toHaveAttribute('aria-expanded', 'true');
    expect(within(painel()).getByRole('heading', { name: 'Estudos do capítulo' })).toHaveFocus();
    expect(painel()).toHaveTextContent(/Nada marcado neste capítulo/);

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('complementary', { name: 'Estudos do capítulo' })).toBeNull();
    expect(botaoPainel()).toHaveFocus();

    await user.click(botaoPainel());
    await user.click(within(painel()).getByRole('button', { name: 'Fechar' }));
    expect(screen.queryByRole('complementary', { name: 'Estudos do capítulo' })).toBeNull();
  });

  it('lista anotações, favoritos e destaques do capítulo na ordem da página', async () => {
    const user = userEvent.setup();
    const destaques = new DestaquesEmMemoria();
    const d = destaque(1, '1:0-1:3', 'VERDE');
    destaques.itens.set(d.id, d);
    renderizarApp({ rota: '/ler/JHN/3', destaques });
    await titulo();

    await user.click(numero(3));
    await user.click(within(barraVersiculo()).getByRole('button', { name: 'Favoritar' }));
    await user.click(numero(1));
    await user.click(within(barraVersiculo()).getByRole('button', { name: 'Favoritar' }));
    await user.click(numero(2));
    await user.click(within(barraVersiculo()).getByRole('button', { name: 'Anotar' }));
    await user.type(within(editor()).getByRole('textbox', { name: 'Texto da nota' }), 'Minha nota');
    await user.click(within(editor()).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(botaoPainel());
    const anotacoes = within(painel()).getByRole('region', { name: 'Anotações (1)' });
    expect(anotacoes).toHaveTextContent('Jo 3:2');
    expect(anotacoes).toHaveTextContent('Minha nota');

    const favoritos = within(painel()).getByRole('region', { name: 'Favoritos (2)' });
    const itens = within(favoritos).getAllByRole('listitem');
    expect(itens.map((li) => li.textContent)).toEqual(['Jo 3:1JHN 3:1', 'Jo 3:3JHN 3:3']);

    const grupoDestaques = within(painel()).getByRole('region', { name: 'Destaques (1)' });
    expect(grupoDestaques).toHaveTextContent('Jo 3:1');
    expect(grupoDestaques).toHaveTextContent('verde');
    expect(grupoDestaques.querySelector('mark[data-cor="VERDE"]')).toHaveTextContent('JHN');
  });

  it('tocar num item leva ao versículo e foca o número; "Editar nota" abre o editor', async () => {
    const user = userEvent.setup();
    renderizarApp({ rota: '/ler/JHN/3' });
    await titulo();

    await user.click(numero(3));
    await user.click(within(barraVersiculo()).getByRole('button', { name: 'Anotar' }));
    await user.type(within(editor()).getByRole('textbox', { name: 'Texto da nota' }), 'Sobre o 3');
    await user.click(within(editor()).getByRole('button', { name: 'Salvar' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    await user.click(botaoPainel());
    await user.click(within(painel()).getByRole('button', { name: 'Jo 3:3' }));
    expect(numero(3)).toHaveFocus();
    // Sem matchMedia (jsdom), vale a gaveta: fecha ao ir para o versículo.
    expect(screen.queryByRole('complementary', { name: 'Estudos do capítulo' })).toBeNull();

    await user.click(botaoPainel());
    await user.click(within(painel()).getByRole('button', { name: 'Editar nota em Jo 3:3' }));
    expect(editor()).toHaveAccessibleName('Nota em João 3:3');
  });

  it('continua aberto ao trocar de capítulo e mostra o novo', async () => {
    const user = userEvent.setup();
    renderizarApp({ rota: '/ler/JHN/3' });
    await titulo();

    await user.click(numero(1));
    await user.click(within(barraVersiculo()).getByRole('button', { name: 'Favoritar' }));
    await user.click(botaoPainel());
    expect(within(painel()).getByRole('region', { name: 'Favoritos (1)' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Próximo capítulo/ }));
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('4'));
    expect(painel()).toHaveTextContent(/Nada marcado neste capítulo/);
  });
});
