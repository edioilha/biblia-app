import { describe, expect, it } from 'vitest';
import { colecao, passagem } from '../../test/dadosLeitor';
import { Colecao, ColecaoId, ColecaoIdInvalidoError, ColecaoInvalidaError } from './Colecao';

const depois = new Date(Date.UTC(2026, 10, 23));
const chaves = (c: Colecao) => c.passagens.map((p) => p.chave());

describe('Colecao (RF10)', () => {
  it('nasce com título limpo, sem passagens ou com a primeira', () => {
    const vazia = colecao(1, '  Promessas   de Deus ');
    expect(vazia.titulo).toBe('Promessas de Deus');
    expect(vazia.passagens).toEqual([]);
    expect(chaves(colecao(2, 'Fé', ['Sl 34:9-10']))).toEqual(['PSA.34.9-10']);
  });

  it('acrescenta no fim, na ordem de adição, sem repetir', () => {
    const c = colecao(1, 'Fé', ['Jo 1:1']);
    const mais = c.adicionar(passagem('Sl 34:9', 10), depois);
    expect(chaves(mais)).toEqual(['JHN.1.1', 'PSA.34.9-10']);
    expect(mais.atualizadoEm).toEqual(depois);
    expect(mais.adicionar(passagem('Jo 1:1'), depois)).toBe(mais);
    // Intervalos diferentes que se cruzam são permitidos.
    expect(chaves(mais.adicionar(passagem('Sl 34:9'), depois))).toHaveLength(3);
  });

  it('remove uma passagem e renomeia', () => {
    const c = colecao(1, 'Fé', ['Jo 1:1', 'Sl 34:9-10']);
    expect(chaves(c.remover(passagem('Jo 1:1'), depois))).toEqual(['PSA.34.9-10']);
    expect(c.remover(passagem('Gn 1:1'), depois)).toBe(c);
    const r = c.renomear('Esperança', depois);
    expect(r.titulo).toBe('Esperança');
    expect(r.criadoEm).toEqual(c.criadoEm);
  });

  it('reconstituir tira passagens repetidas', () => {
    const c = colecao(1, 'Fé');
    const r = Colecao.reconstituir(
      c.id,
      c.titulo,
      [passagem('Jo 1:1'), passagem('Jo 1:1')],
      c.criadoEm,
      c.atualizadoEm,
    );
    expect(chaves(r)).toEqual(['JHN.1.1']);
  });

  it.each([
    ['título vazio', () => colecao(1, '   ')],
    ['título longo demais', () => colecao(1, 'x'.repeat(121))],
    [
      'data inválida',
      () => Colecao.reconstituir(colecao(1, 'a').id, 'a', [], new Date('x'), new Date()),
    ],
    [
      'atualizada antes de criada',
      () => Colecao.reconstituir(colecao(1, 'a').id, 'a', [], depois, new Date(0)),
    ],
  ])('recusa %s', (_, criar) => {
    expect(criar).toThrow(ColecaoInvalidaError);
  });

  it('id precisa ser UUID', () => {
    expect(() => ColecaoId.de('abc')).toThrow(ColecaoIdInvalidoError);
  });

  it('juntarCom mantém a ordem desta e não perde passagens', () => {
    const a = colecao(1, 'A', ['Jo 1:1']);
    const b = colecao(1, 'B', ['Gn 1:1', 'Jo 1:1'], 0);
    const j = a.juntarCom(b);
    expect(chaves(j)).toEqual(['JHN.1.1', 'GEN.1.1']);
    expect(j.titulo).toBe('A');
    expect(j.criadoEm).toEqual(b.criadoEm);
    expect(a.juntarCom(a)).toBe(a);
  });

  it('posicaoDe dá o índice e as vizinhas (RF10.7)', () => {
    const c = colecao(1, 'Fé', ['Sl 34:9-10', 'Jo 1:1', 'Rm 8:28']);
    const meio = c.posicaoDe(passagem('Jo 1:1'));
    expect(meio?.indice).toBe(1);
    expect(meio?.anterior?.chave()).toBe('PSA.34.9-10');
    expect(meio?.proxima?.chave()).toBe('ROM.8.28');
    expect(c.posicaoDe(passagem('Sl 34:9', 10))?.anterior).toBeNull();
    expect(c.posicaoDe(passagem('Rm 8:28'))?.proxima).toBeNull();
    expect(c.posicaoDe(passagem('Sl 34:9'))).toBeNull();
  });
});
