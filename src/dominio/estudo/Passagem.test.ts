import { describe, expect, it } from 'vitest';
import { Canon, Referencia } from '../biblia';
import { Passagem, PassagemInvalidaError } from './Passagem';

const canon = new Canon();
const ref = (t: string) => Referencia.parse(t, canon);
const salmos = canon.livro(ref('Sl 1').livro);

describe('Passagem', () => {
  it('um versículo ou um intervalo seguido dentro do capítulo', () => {
    const um = Passagem.criar(ref('Jo 1:1'));
    expect(um.chave()).toBe('JHN.1.1');
    expect(um.variosVersiculos).toBe(false);

    const varios = Passagem.criar(ref('Sl 34:9'), 10);
    expect(varios.chave()).toBe('PSA.34.9-10');
    expect(varios.formatar(salmos)).toBe('Salmos 34:9–10');
    expect(varios.capitulo.chave()).toBe('PSA.34');
    expect(varios.primeiro).toBe(9);
    expect(varios.ultimo).toBe(10);
  });

  it('lê a chave de volta', () => {
    for (const chave of ['JHN.1.1', 'PSA.34.9-10']) {
      expect(Passagem.deChave(chave, canon).chave()).toBe(chave);
    }
    expect(Passagem.deChave('PSA.34.9-9', canon).chave()).toBe('PSA.34.9');
  });

  it.each([
    ['capítulo sem versículo', () => Passagem.criar(ref('Jo 1'))],
    ['fim antes do início', () => Passagem.criar(ref('Sl 34:9'), 8)],
    ['fim não inteiro', () => Passagem.criar(ref('Sl 34:9'), 9.5)],
    ['chave malformada', () => Passagem.deChave('PSA.34', canon)],
    ['chave com lixo', () => Passagem.deChave('PSA.34.9-x', canon)],
  ])('recusa %s', (_, criar) => {
    expect(criar).toThrow(PassagemInvalidaError);
  });

  it('equals compara início e fim', () => {
    expect(Passagem.criar(ref('Sl 34:9'), 10).equals(Passagem.criar(ref('Sl 34:9'), 10))).toBe(
      true,
    );
    expect(Passagem.criar(ref('Sl 34:9')).equals(Passagem.criar(ref('Sl 34:9'), 10))).toBe(false);
  });
});
