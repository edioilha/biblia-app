import { describe, expect, it, vi } from 'vitest';
import type { FonteVersao, LivroImportado } from '../../aplicacao/portas';
import { CodigoLivro, VersaoId } from '../../dominio/biblia';
import { FonteComposta } from './FonteComposta';

const arc = VersaoId.de('ARC');
const tb = VersaoId.de('TB');
const judas = CodigoLivro.de('JUD');
const livroExemplo = (texto: string): LivroImportado => ({
  livro: judas,
  capitulos: [[[1, texto]]],
});

describe('FonteComposta', () => {
  it('usa a fonte específica para versões mapeadas e a padrão para as demais', async () => {
    const padrao: FonteVersao = {
      carregarLivro: vi.fn(async () => livroExemplo('remoto')),
    };
    const local: FonteVersao = {
      carregarLivro: vi.fn(async () => livroExemplo('local')),
    };
    const fonte = new FonteComposta(padrao, new Map([[arc, local]]));
    const controle = new AbortController();

    expect(await fonte.carregarLivro(arc, judas, controle.signal)).toEqual(livroExemplo('local'));
    expect(local.carregarLivro).toHaveBeenCalledWith(arc, judas, controle.signal);
    expect(padrao.carregarLivro).not.toHaveBeenCalled();

    expect(await fonte.carregarLivro(tb, judas)).toEqual(livroExemplo('remoto'));
    expect(padrao.carregarLivro).toHaveBeenCalledWith(tb, judas, undefined);
  });
});
