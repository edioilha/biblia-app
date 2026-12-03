import type { Colecao, Passagem } from '../../dominio/estudo';
import type { ColecaoRepository } from '../portas';

/** Passagem da coleção com o texto do primeiro versículo na versão exibida. */
export interface ItemColecao {
  readonly passagem: Passagem;
  /** Vazio quando a versão não tem o capítulo. */
  readonly texto: string;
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
