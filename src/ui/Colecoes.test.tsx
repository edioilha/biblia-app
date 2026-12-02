import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { colecao, idColecao } from '../test/dadosLeitor';
import { ColecoesEmMemoria } from '../test/fakes';
import { renderizarApp } from '../test/renderizarApp';
import { registrarAvisoDestaqueVisto } from './avisoDestaque';

beforeEach(() => {
  localStorage.clear();
  registrarAvisoDestaqueVisto();
});

// Textos sintéticos: "<LIVRO> <cap>:<v>", 3 versículos por capítulo (fakes.livroSintetico).
const chaves = (repo: ColecoesEmMemoria, n = 1) =>
  repo.itens.get(idColecao(n))?.passagens.map((p) => p.chave());
const dialogo = (nome: string) => screen.getByRole('dialog', { name: nome });

function selecionar(a: number, de: number, b: number, ate: number) {
  const texto = (n: number) => {
    const el = document.querySelector(`[data-texto-versiculo="${n}"]`);
    const t = el && document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode();
    if (!(t instanceof Text)) throw new Error(`versículo ${n}`);
    return t;
  };
  act(() => {
    const r = document.createRange();
    r.setStart(texto(a), de);
    r.setEnd(texto(b), ate);
    document.getSelection()?.removeAllRanges();
    document.getSelection()?.addRange(r);
    document.dispatchEvent(new Event('selectionchange'));
  });
}

describe('Coleções (UC14)', () => {
  it('na leitura, cria uma coleção a partir do versículo e depois tira o versículo dela', async () => {
    const user = userEvent.setup();
    const colecoes = new ColecoesEmMemoria();
    renderizarApp({ rota: '/ler/JHN/3', colecoes });
    await screen.findByRole('heading', { level: 1 });

    await user.click(screen.getByRole('button', { name: 'Versículo 2' }));
    await user.click(screen.getByRole('button', { name: 'Adicionar à coleção' }));
    const d = dialogo('Adicionar à coleção');
    expect(within(d).getByText('João 3:2')).toBeInTheDocument();
    expect(await within(d).findByText(/ainda não tem coleções/)).toBeInTheDocument();
    expect(within(d).getByRole('textbox', { name: 'Nova coleção' })).toHaveFocus();

    await user.keyboard('Fé{Enter}');
    await waitFor(() => expect(within(d).getByRole('checkbox', { name: /Fé/ })).toBeChecked());
    expect(within(d).getByRole('status')).toHaveTextContent('Coleção Fé criada com João 3:2.');
    const [criada] = colecoes.itens.values();
    expect(criada?.passagens.map((p) => p.chave())).toEqual(['JHN.3.2']);

    await user.click(within(d).getByRole('checkbox', { name: /Fé/ }));
    await waitFor(() => expect(criada && colecoes.itens.get(criada.id)?.passagens).toEqual([]));
    await user.click(within(d).getByRole('button', { name: 'Concluir' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a seleção de vários versículos entra como um item só (versículos inteiros)', async () => {
    const user = userEvent.setup();
    const colecoes = new ColecoesEmMemoria();
    await colecoes.salvar(colecao(1, 'Louvor'));
    renderizarApp({ rota: '/ler/JHN/3', colecoes });
    await screen.findByRole('heading', { level: 1 });

    // Do meio do v. 1 até o começo do v. 3: entram os versículos 1 e 2.
    selecionar(1, 2, 3, 0);
    const barra = screen.getByRole('region', { name: 'Marcar trecho selecionado' });
    await user.click(within(barra).getByRole('button', { name: 'Adicionar à coleção' }));
    const d = dialogo('Adicionar à coleção');
    expect(within(d).getByText('João 3:1–2')).toBeInTheDocument();
    await user.click(await within(d).findByRole('checkbox', { name: /Louvor/ }));
    await waitFor(() => expect(chaves(colecoes)).toEqual(['JHN.3.1-2']));
  });

  it('em Meus Estudos, cria a coleção e adiciona textos escolhendo livro, capítulo e versículos', async () => {
    const user = userEvent.setup();
    const colecoes = new ColecoesEmMemoria();
    renderizarApp({ rota: '/estudos?aba=colecoes', colecoes });

    const aba = await screen.findByRole('tab', { name: /^Coleções/ });
    expect(aba).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText(/Nenhuma coleção ainda/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Nova coleção' }));
    await user.type(
      within(dialogo('Nova coleção')).getByRole('textbox', { name: 'Título' }),
      'Criação{Enter}',
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Criação' })).toBeInTheDocument();
    expect(screen.getByText('0 textos')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '+ Adicionar texto' }));
    const d = dialogo('Adicionar texto');
    await user.selectOptions(within(d).getByRole('combobox', { name: 'Livro' }), 'Salmos');
    await user.selectOptions(within(d).getByRole('combobox', { name: 'Capítulo' }), '23');
    await waitFor(() =>
      expect(within(d).getByRole('combobox', { name: 'Até o' })).not.toBeDisabled(),
    );
    await user.selectOptions(within(d).getByRole('combobox', { name: 'Até o' }), '2');
    expect(within(d).getByText('Salmos 23:1–2')).toBeInTheDocument();
    expect(within(d).getByText('PSA 23:2')).toBeInTheDocument();
    await user.click(within(d).getByRole('button', { name: 'Adicionar' }));
    await waitFor(() =>
      expect(within(d).getByRole('status')).toHaveTextContent('Salmos 23:1–2 adicionado.'),
    );
    expect(within(d).getByRole('button', { name: 'Adicionar' })).toBeDisabled();

    // Outro texto, no mesmo diálogo.
    await user.selectOptions(within(d).getByRole('combobox', { name: 'Livro' }), 'João');
    await waitFor(() =>
      expect(within(d).getByRole('button', { name: 'Adicionar' })).not.toBeDisabled(),
    );
    await user.click(within(d).getByRole('button', { name: 'Adicionar' }));
    await waitFor(() => expect(screen.getByText('2 textos')).toBeInTheDocument());
    await user.click(within(d).getByRole('button', { name: 'Concluir' }));

    const lista = screen.getByRole('list', { name: 'Textos de Criação' });
    const itens = within(lista).getAllByRole('link');
    expect(itens.map((l) => l.textContent)).toEqual(['Salmos 23:1–2PSA 23:1 …', 'João 1:1JHN 1:1']);
    expect(itens[0]).toHaveAttribute(
      'href',
      `/ler/PSA/23/1?colecao=${[...colecoes.itens.keys()][0]}&p=PSA.23.1-2`,
    );
  });

  it('renomeia, remove um texto e exclui a coleção', async () => {
    const user = userEvent.setup();
    const colecoes = new ColecoesEmMemoria();
    await colecoes.salvar(colecao(1, 'Fé', ['Sl 23:1-2', 'Jo 1:1']));
    renderizarApp({ rota: '/estudos?aba=colecoes', colecoes });

    const link = await screen.findByRole('link', { name: /Fé/ });
    expect(link).toHaveTextContent('2 textos');
    await waitFor(() =>
      expect(screen.getByRole('tab', { name: /^Coleções/ })).toHaveTextContent('Coleções1'),
    );
    await user.click(link);

    await user.click(await screen.findByRole('button', { name: 'Ações da coleção Fé' }));
    await user.click(screen.getByRole('menuitem', { name: 'Renomear' }));
    const campo = within(dialogo('Renomear coleção')).getByRole('textbox', { name: 'Título' });
    await user.clear(campo);
    await user.type(campo, 'Esperança{Enter}');
    expect(await screen.findByRole('heading', { level: 1, name: 'Esperança' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ações de João 1:1' }));
    await user.click(screen.getByRole('menuitem', { name: 'Remover da coleção' }));
    await user.click(
      within(dialogo('Remover da coleção?')).getByRole('button', { name: 'Remover' }),
    );
    await waitFor(() => expect(chaves(colecoes)).toEqual(['PSA.23.1-2']));

    await user.click(screen.getByRole('button', { name: 'Ações da coleção Esperança' }));
    await user.click(screen.getByRole('menuitem', { name: 'Excluir coleção' }));
    await user.click(
      within(dialogo('Excluir coleção?')).getByRole('button', { name: 'Excluir coleção' }),
    );
    expect(await screen.findByText(/Nenhuma coleção ainda/)).toBeInTheDocument();
    expect(colecoes.itens.size).toBe(0);
  });

  it.each([
    ['id inválido', 'nao-existe'],
    ['coleção excluída', idColecao(9)],
  ])('endereço de coleção inexistente (%s)', async (_, id) => {
    renderizarApp({ rota: `/estudos/colecoes/${id}` });
    expect(await screen.findByText('Coleção não encontrada')).toBeInTheDocument();
  });

  it('aberta pela coleção, a leitura realça a passagem e vai para a anterior e a próxima (RF10.7)', async () => {
    const user = userEvent.setup();
    const colecoes = new ColecoesEmMemoria();
    await colecoes.salvar(colecao(1, 'Fé', ['Jo 3:2-3', 'Gn 1:1']));
    renderizarApp({ rota: `/estudos/colecoes/${idColecao(1)}`, colecoes });

    await user.click(await screen.findByRole('link', { name: /João 3:2–3/ }));
    const faixa = await screen.findByRole('navigation', { name: 'Coleção' });
    expect(faixa).toHaveTextContent('João 3:2–3 · 1 de 2');
    expect(within(faixa).queryByRole('link', { name: /^Anterior/ })).toBeNull();
    const foco = [...document.querySelectorAll('.versiculo-foco')].map((e) => e.id);
    expect(foco).toEqual(['v2', 'v3']);

    // Trocar de capítulo pelas setas mantém a faixa.
    await user.click(screen.getByRole('button', { name: /^Próximo capítulo/ }));
    expect(
      await screen.findByRole('heading', { level: 1, name: /JoãoCapítulo 4/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Coleção' })).toHaveTextContent('1 de 2');

    await user.click(
      within(screen.getByRole('navigation', { name: 'Coleção' })).getByRole('link', {
        name: 'Próximo: Gênesis 1:1',
      }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: /GênesisCapítulo 1/ }),
    ).toBeInTheDocument();
    const nova = screen.getByRole('navigation', { name: 'Coleção' });
    expect(nova).toHaveTextContent('Gênesis 1:1 · 2 de 2');
    expect(within(nova).queryByRole('link', { name: /^Próximo/ })).toBeNull();
    expect(within(nova).getByRole('link', { name: 'Anterior: João 3:2–3' })).toBeInTheDocument();

    await user.click(within(nova).getByRole('link', { name: 'Sair da coleção' }));
    await waitFor(() => expect(screen.queryByRole('navigation', { name: 'Coleção' })).toBeNull());
    expect(
      screen.getByRole('heading', { level: 1, name: /GênesisCapítulo 1/ }),
    ).toBeInTheDocument();
  });

  it('sem coleção na URL, ou com uma passagem que saiu dela, não há faixa', async () => {
    const colecoes = new ColecoesEmMemoria();
    await colecoes.salvar(colecao(1, 'Fé', ['Gn 1:1']));
    renderizarApp({ rota: `/ler/JHN/3/2?colecao=${idColecao(1)}&p=JHN.3.2`, colecoes });
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    await waitFor(() => expect(document.querySelector('.versiculo-foco')?.id).toBe('v2'));
    expect(screen.queryByRole('navigation', { name: 'Coleção' })).toBeNull();
  });
});
