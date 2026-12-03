import type { Capitulo, Referencia, VersaoId } from '../../dominio/biblia';
import type { Colecao, ColecaoId } from '../../dominio/estudo';
import type { ColecaoRepository, TextoBiblicoRepository } from '../portas';
import { ColecaoInexistenteError } from './colecoes';
import type { ItemColecao } from './ListarColecoes';

export interface ColecaoAberta {
  readonly colecao: Colecao;
  readonly itens: readonly ItemColecao[];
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
