import { describe, expect, it } from 'vitest';
import { ArquivoVersaoInvalidoError } from '../../aplicacao/casos-de-uso';
import { Canon } from '../../dominio/biblia';
import { LeitorVersaoJson } from './LeitorVersaoJson';

const canon = new Canon();
const leitor = new LeitorVersaoJson(canon);

function criarBibliaSimples(texto = 'Texto  original… com  espaço') {
  return canon.livros().map((l) => ({
    abbrev: l.abreviacao,
    name: l.nome,
    chapters: Array.from({ length: l.totalCapitulos }, (_, c) => [
      `${l.codigo.valor} ${c + 1}:1 ${texto}`,
    ]),
  }));
}

describe('LeitorVersaoJson (BL-15)', () => {
  it('lê formato array de 66 livros (estilo ARC.json) preservando cada caractere do texto', () => {
    const json = `\uFEFF${JSON.stringify(criarBibliaSimples())}`;
    const resultado = leitor.ler(json);

    expect(resultado.livros).toHaveLength(66);
    expect(resultado.totalCapitulos).toBe(1189);
    expect(resultado.totalVersiculos).toBe(1189);
    expect(resultado.livros[0]?.livro.valor).toBe('GEN');
    expect(resultado.livros[0]?.capitulos[0]?.[0]).toEqual([
      1,
      'GEN 1:1 Texto  original… com  espaço',
    ]);
  });

  it('aceita formato canônico biblia.data e formato embarcado (inclusive dentro de { livros })', () => {
    const bibliaData = canon.livros().map((l) => ({
      code: l.codigo.valor,
      chapters: Array.from({ length: l.totalCapitulos }, (_, c) => ({
        number: c + 1,
        verses: [{ number: 1, text: `BD ${l.codigo.valor} ${c + 1}:1` }],
      })),
    }));
    const resBd = leitor.ler(JSON.stringify(bibliaData));
    expect(resBd.livros[42]?.capitulos[2]?.[0]).toEqual([1, 'BD JHN 3:1']);

    const embarcado = {
      livros: canon.livros().map((l) => ({
        formato: 1,
        livro: l.codigo.valor,
        capitulos: Array.from({ length: l.totalCapitulos }, (_, c) => [
          [1, `EMB ${l.codigo.valor} ${c + 1}:1`],
        ]),
      })),
    };
    const resEmb = leitor.ler(JSON.stringify(embarcado));
    expect(resEmb.livros[65]?.capitulos[21]?.[0]).toEqual([1, 'EMB REV 22:1']);
  });

  it('rejeita entradas hostis, JSON inválido, livros trocados ou versículos vazios (BL-16)', () => {
    expect(() => leitor.ler('{quebrado')).toThrow(ArquivoVersaoInvalidoError);
    expect(() => leitor.ler('null')).toThrow(ArquivoVersaoInvalidoError);
    expect(() => leitor.ler('[]')).toThrow(/0 livros; uma tradução completa precisa ter 66/);

    const trocado = criarBibliaSimples();
    const [gn, ex] = trocado;
    if (gn && ex) {
      trocado[0] = ex;
      trocado[1] = gn;
    }
    expect(() => leitor.ler(JSON.stringify(trocado))).toThrow(/fora de ordem/);

    const capFaltando = criarBibliaSimples();
    if (capFaltando[0]) capFaltando[0].chapters = capFaltando[0].chapters.slice(0, 49);
    expect(() => leitor.ler(JSON.stringify(capFaltando))).toThrow(/49 capítulos; esperado 50/);

    const versoVazio = criarBibliaSimples();
    if (versoVazio[0]?.chapters[0]) versoVazio[0].chapters[0] = ['   '];
    expect(() => leitor.ler(JSON.stringify(versoVazio))).toThrow(/versículo 1:1 vazio/);

    const capVazio = criarBibliaSimples();
    if (capVazio[0]) capVazio[0].chapters[0] = [];
    expect(() => leitor.ler(JSON.stringify(capVazio))).toThrow(/capítulo 1 sem versículos/);
  });
});
