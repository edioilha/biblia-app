import 'fake-indexeddb/auto';
import { Dexie } from 'dexie';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { colecao, idColecao } from '../../test/dadosLeitor';
import { canon } from '../../test/destaques';
import { BancoApp } from './BancoApp';
import { DexieColecaoRepository } from './DexieColecaoRepository';

describe('DexieColecaoRepository', () => {
  let db: BancoApp;
  let repo: DexieColecaoRepository;

  beforeEach(() => {
    db = new BancoApp(`teste-${crypto.randomUUID()}`);
    repo = new DexieColecaoRepository(db, canon);
  });
  afterEach(() => db.delete());

  it('salva, lê, lista e remove', async () => {
    await repo.salvar(colecao(1, 'Fé', ['Sl 34:9-10', 'Jo 1:1']));
    await repo.salvar(colecao(2, 'Louvor'));

    const lida = await repo.porId(idColecao(1));
    expect(lida?.titulo).toBe('Fé');
    expect(lida?.passagens.map((p) => p.chave())).toEqual(['PSA.34.9-10', 'JHN.1.1']);
    expect((await repo.todas()).map((c) => c.titulo).sort()).toEqual(['Fé', 'Louvor']);

    await repo.remover(idColecao(1));
    expect(await repo.porId(idColecao(1))).toBeNull();
  });

  it('grava o registro no formato do schema', async () => {
    await repo.salvar(colecao(1, 'Fé', ['Sl 34:9-10']));
    expect(await db.colecoes.get(idColecao(1))).toEqual({
      id: idColecao(1),
      titulo: 'Fé',
      passagens: ['PSA.34.9-10'],
      criadoEm: new Date(Date.UTC(2026, 10, 22, 8, 1)),
      atualizadoEm: new Date(Date.UTC(2026, 10, 22, 8, 1)),
    });
  });

  it('ignora registros inválidos', async () => {
    const valido = { criadoEm: new Date(), atualizadoEm: new Date() };
    await db.colecoes.bulkPut([
      { ...valido, id: idColecao(1), titulo: '', passagens: [] },
      { ...valido, id: idColecao(2), titulo: 'x', passagens: ['XXX.1.1'] },
    ]);
    expect(await repo.todas()).toEqual([]);
    expect(await repo.porId(idColecao(2))).toBeNull();
  });
});

describe('BancoApp — migração v5 → v6', () => {
  it('preserva as inscrições e cria a tabela de coleções', async () => {
    const nome = `teste-${crypto.randomUUID()}`;
    const v5 = new Dexie(nome);
    v5.version(1).stores({
      capitulos: '[versaoId+livro+numero], versaoId',
      versoes: 'versaoId',
      preferencias: 'id',
    });
    v5.version(2).stores({ favoritos: 'id, &chave, [livro+capitulo], criadoEm' });
    v5.version(3).stores({ destaques: 'id, [versaoId+livro+capitulo], criadoEm' });
    v5.version(4).stores({ anotacoes: 'id, [livro+capitulo], atualizadoEm, destaqueId' });
    v5.version(5).stores({ inscricoes: 'id, &planoId' });
    await v5.table('inscricoes').put({ id: 'i1', planoId: 'p1' });
    v5.close();

    const db = new BancoApp(nome);
    expect(await db.inscricoes.count()).toBe(1);
    expect(await db.colecoes.count()).toBe(0);
    expect(db.verno).toBe(6);
    await db.delete();
  });
});
