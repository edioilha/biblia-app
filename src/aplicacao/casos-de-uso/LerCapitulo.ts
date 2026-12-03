import type { Capitulo, Referencia, VersaoId } from '../../dominio/biblia';
import type { TextoBiblicoRepository } from '../portas';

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
