import type { Colecao, ColecaoId, Passagem } from '../../dominio/estudo';
import type { ColecaoRepository, Relogio } from '../portas';
import { ColecaoInexistenteError } from './colecoes';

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
