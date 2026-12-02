import { describe, expect, it } from 'vitest';
import { idColecao, passagem } from '../test/dadosLeitor';
import { canon } from '../test/destaques';
import { caminhoNaColecao, contextoColecaoDaUrl } from './rotas';

const daUrl = (q: string) => contextoColecaoDaUrl(new URLSearchParams(q), canon);

describe('leitura aberta pela coleção (RF10.7)', () => {
  it('caminho com a coleção e a passagem, e o inverso', () => {
    const caminho = caminhoNaColecao(idColecao(1), passagem('Sl 34:9', 10));
    expect(caminho).toBe(`/ler/PSA/34/9?colecao=${idColecao(1)}&p=PSA.34.9-10`);
    const contexto = daUrl(caminho.split('?')[1] ?? '');
    expect(contexto?.id).toBe(idColecao(1));
    expect(contexto?.passagem.chave()).toBe('PSA.34.9-10');
  });

  it.each([
    '',
    'colecao=x&p=PSA.34.9',
    `colecao=${idColecao(1)}`,
    `colecao=${idColecao(1)}&p=ZZZ.1.1`,
  ])('sem contexto válido: "%s"', (q) => expect(daUrl(q)).toBeNull());
});
