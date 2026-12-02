import { beforeEach, describe, expect, it } from 'vitest';
import { Referencia } from '../../dominio/biblia';
import { colecao, idColecao, passagem } from '../../test/dadosLeitor';
import { BLIVRE, canon } from '../../test/destaques';
import {
  ColecoesEmMemoria,
  GeradorIdSequencial,
  RelogioFixo,
  TextoBiblicoEmMemoria,
  livroSintetico,
} from '../../test/fakes';
import {
  AbrirColecao,
  ColecaoInexistenteError,
  CriarColecao,
  EditarColecao,
  LerCapitulo,
  ListarColecoes,
} from './colecoes';

describe('Coleções (UC14)', () => {
  let repo: ColecoesEmMemoria;
  let relogio: RelogioFixo;
  let texto: TextoBiblicoEmMemoria;

  beforeEach(async () => {
    repo = new ColecoesEmMemoria();
    relogio = new RelogioFixo(new Date(Date.UTC(2026, 10, 25)));
    texto = new TextoBiblicoEmMemoria(canon);
    await texto.importar(BLIVRE, [livroSintetico(canon, 'PSA', 12), livroSintetico(canon, 'JHN')]);
  });

  it('cria a coleção vazia ou já com a passagem escolhida na leitura', async () => {
    const criar = new CriarColecao(repo, relogio, new GeradorIdSequencial());
    const vazia = await criar.executar('Criação');
    const cheia = await criar.executar('Fé', passagem('Sl 34:9', 10));
    expect(vazia.passagens).toEqual([]);
    expect(cheia.passagens.map((p) => p.chave())).toEqual(['PSA.34.9-10']);
    expect(repo.itens.size).toBe(2);
  });

  it('lista da editada por último para a mais antiga', async () => {
    await repo.salvar(colecao(1, 'Antiga', [], 1));
    await repo.salvar(colecao(2, 'Nova', [], 5));
    await repo.salvar(colecao(3, 'Meio', [], 3));
    const lista = await new ListarColecoes(repo).executar();
    expect(lista.map((c) => c.titulo)).toEqual(['Nova', 'Meio', 'Antiga']);
  });

  it('abre com o texto do primeiro versículo de cada passagem', async () => {
    await repo.salvar(colecao(1, 'Fé', ['Sl 34:9-10', 'Jo 1:1', 'Ap 1:1']));
    const aberta = await new AbrirColecao(repo, texto).executar(BLIVRE, idColecao(1));
    expect(aberta.itens.map((i) => [i.passagem.chave(), i.texto])).toEqual([
      ['PSA.34.9-10', 'PSA 34:9'],
      ['JHN.1.1', 'JHN 1:1'],
      ['REV.1.1', ''],
    ]);
  });

  it('adiciona, remove, renomeia e exclui', async () => {
    await repo.salvar(colecao(1, 'Fé', ['Jo 1:1']));
    const editar = new EditarColecao(repo, relogio);
    const id = idColecao(1);

    await editar.adicionar(id, passagem('Sl 34:9', 10));
    await editar.adicionar(id, passagem('Jo 1:1'));
    expect((await repo.porId(id))?.passagens.map((p) => p.chave())).toEqual([
      'JHN.1.1',
      'PSA.34.9-10',
    ]);
    expect((await repo.porId(id))?.atualizadoEm).toEqual(relogio.agora());

    await editar.remover(id, passagem('Jo 1:1'));
    await editar.renomear(id, 'Esperança');
    const c = await repo.porId(id);
    expect(c?.titulo).toBe('Esperança');
    expect(c?.passagens.map((p) => p.chave())).toEqual(['PSA.34.9-10']);

    await editar.excluir(id);
    expect(await repo.porId(id)).toBeNull();
    await expect(editar.renomear(id, 'x')).rejects.toThrow(ColecaoInexistenteError);
    await expect(new AbrirColecao(repo, texto).executar(BLIVRE, id)).rejects.toThrow(
      ColecaoInexistenteError,
    );
  });

  it('lê o capítulo da versão sem mexer na posição de leitura', async () => {
    const ler = new LerCapitulo(texto);
    const cap = await ler.executar(BLIVRE, Referencia.parse('Sl 34:9', canon));
    expect(cap?.versiculos).toHaveLength(12);
    expect(await ler.executar(BLIVRE, Referencia.parse('Gn 1', canon))).toBeNull();
  });
});
