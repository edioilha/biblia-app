import { describe, expect, it } from 'vitest';
import { DADOS_CANON } from '../../src/dominio/biblia/dados-canon.ts';
import { DadosInvalidosError } from '../../src/infraestrutura/fontes/normalizar.ts';
import { converterArc, type LivroArcOrigem } from './preparar-arc.ts';

function criarBibliaValida(): LivroArcOrigem[] {
  return DADOS_CANON.map(([, name, abbrev, totalCapitulos]) => ({
    abbrev,
    name,
    chapters: Array.from({ length: totalCapitulos }, (_, c) => [
      `${abbrev} ${c + 1}:1  texto  original…`,
    ]),
  }));
}

describe('converterArc', () => {
  it('converte os 66 livros para o formato embarcado preservando o texto exato', () => {
    const origem = criarBibliaValida();
    const convertidos = converterArc(origem);

    expect(convertidos).toHaveLength(66);
    expect(convertidos[0]).toEqual({
      formato: 1,
      livro: 'GEN',
      capitulos: Array.from({ length: 50 }, (_, c) => [[1, `Gn ${c + 1}:1  texto  original…`]]),
    });
    expect(convertidos[65]?.livro).toBe('REV');
    expect(convertidos[65]?.capitulos).toHaveLength(22);
  });

  it('rejeita entrada fora do cânon, livro trocado, capítulo faltando ou versículo vazio', () => {
    expect(() => converterArc({})).toThrow(DadosInvalidosError);
    expect(() => converterArc([])).toThrow(DadosInvalidosError);

    const livroTrocado = criarBibliaValida();
    livroTrocado[0] = { abbrev: 'Êx', name: 'Êxodo', chapters: livroTrocado[0]?.chapters ?? [] };
    expect(() => converterArc(livroTrocado)).toThrow(/GEN: livro inesperado/);

    const capituloFaltando = criarBibliaValida();
    capituloFaltando[0] = {
      abbrev: 'Gn',
      name: 'Gênesis',
      chapters: (capituloFaltando[0]?.chapters ?? []).slice(0, 49),
    };
    expect(() => converterArc(capituloFaltando)).toThrow(/GEN: 49 capítulos; esperado 50/);

    const versiculoVazio = criarBibliaValida();
    versiculoVazio[0] = {
      abbrev: 'Gn',
      name: 'Gênesis',
      chapters: [['   '], ...(versiculoVazio[0]?.chapters ?? []).slice(1)],
    };
    expect(() => converterArc(versiculoVazio)).toThrow(/GEN: 1:1 vazio/);
  });
});
