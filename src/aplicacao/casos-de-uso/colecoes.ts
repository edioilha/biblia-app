import type { Capitulo, Referencia, VersaoId } from '../../dominio/biblia';
import { Colecao, ColecaoId, type Passagem } from '../../dominio/estudo';
import { ErroAplicacao } from '../ErroAplicacao';
import type { ColecaoRepository, GeradorId, Relogio, TextoBiblicoRepository } from '../portas';

export class ColecaoInexistenteError extends ErroAplicacao {
  constructor(id: ColecaoId) {
    super(`A coleção ${id} não existe (pode ter sido excluída).`);
  }
}

/** Passagem da coleção com o texto do primeiro versículo na versão exibida. */
export interface ItemColecao {
  readonly passagem: Passagem;
  /** Vazio quando a versão não tem o capítulo. */
  readonly texto: string;
}

export interface ColecaoAberta {
  readonly colecao: Colecao;
  readonly itens: readonly ItemColecao[];
}

/** UC14 — coleções da editada por último para a mais antiga (empate: pelo título). */
export class ListarColecoes {
  constructor(private readonly colecoes: ColecaoRepository) {}

  async executar(): Promise<Colecao[]> {
    const todas = await this.colecoes.todas();
    return todas.sort(
      (a, b) =>
        b.atualizadoEm.getTime() - a.atualizadoEm.getTime() ||
        a.titulo.localeCompare(b.titulo, 'pt-BR'),
    );
  }
}

/** UC14 — abre a coleção com o primeiro versículo de cada passagem (RF10.4). */
export class AbrirColecao {
  constructor(
    private readonly colecoes: ColecaoRepository,
    private readonly texto: TextoBiblicoRepository,
  ) {}

  async executar(versao: VersaoId, id: ColecaoId): Promise<ColecaoAberta> {
    const colecao = await this.colecoes.porId(id);
    if (!colecao) throw new ColecaoInexistenteError(id);
    const capitulos = new Map<string, Promise<Capitulo | null>>();
    const capitulo = (ref: Referencia) => {
      const chave = ref.chave();
      let c = capitulos.get(chave);
      if (!c) {
        c = this.texto.obterCapitulo(versao, ref);
        capitulos.set(chave, c);
      }
      return c;
    };
    const itens = await Promise.all(
      colecao.passagens.map(async (passagem) => ({
        passagem,
        texto: (await capitulo(passagem.capitulo))?.versiculo(passagem.primeiro)?.texto ?? '',
      })),
    );
    return { colecao, itens };
  }
}

/** UC14 passo 1 / A1 — cria a coleção, já com a primeira passagem quando vem da leitura. */
export class CriarColecao {
  constructor(
    private readonly colecoes: ColecaoRepository,
    private readonly relogio: Relogio,
    private readonly gerador: GeradorId,
  ) {}

  async executar(titulo: string, passagem: Passagem | null = null): Promise<Colecao> {
    const nova = Colecao.nova(
      ColecaoId.de(this.gerador.novo()),
      titulo,
      this.relogio.agora(),
      passagem ? [passagem] : [],
    );
    await this.colecoes.salvar(nova);
    return nova;
  }
}

/** UC14 — mudanças numa coleção existente: renomear, adicionar, remover passagem, excluir. */
export class EditarColecao {
  constructor(
    private readonly colecoes: ColecaoRepository,
    private readonly relogio: Relogio,
  ) {}

  renomear(id: ColecaoId, titulo: string): Promise<Colecao> {
    return this.alterar(id, (c, agora) => c.renomear(titulo, agora));
  }

  /** Não repete: se a passagem já está na coleção, nada muda. */
  adicionar(id: ColecaoId, passagem: Passagem): Promise<Colecao> {
    return this.alterar(id, (c, agora) => c.adicionar(passagem, agora));
  }

  remover(id: ColecaoId, passagem: Passagem): Promise<Colecao> {
    return this.alterar(id, (c, agora) => c.remover(passagem, agora));
  }

  /** Só a coleção some: favoritos, destaques e anotações das passagens continuam. */
  async excluir(id: ColecaoId): Promise<void> {
    await this.colecoes.remover(id);
  }

  private async alterar(
    id: ColecaoId,
    mudar: (atual: Colecao, agora: Date) => Colecao,
  ): Promise<Colecao> {
    const atual = await this.colecoes.porId(id);
    if (!atual) throw new ColecaoInexistenteError(id);
    const nova = mudar(atual, this.relogio.agora());
    if (nova !== atual) await this.colecoes.salvar(nova);
    return nova;
  }
}

/**
 * UC14 A1 — texto de um capítulo na versão exibida, para escolher os versículos de uma
 * passagem. Diferente de AbrirCapitulo, não muda a posição de leitura.
 */
export class LerCapitulo {
  constructor(private readonly texto: TextoBiblicoRepository) {}

  executar(versao: VersaoId, capitulo: Referencia): Promise<Capitulo | null> {
    return this.texto.obterCapitulo(versao, capitulo.doCapitulo());
  }
}
