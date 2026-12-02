import { ErroDominio } from '../compartilhado/ErroDominio';
import { normalizarUuid } from '../compartilhado/uuid';
import type { Passagem } from './Passagem';

/** Identificador de uma coleção: UUID (v7, gerado no cliente — docs/04 §1). */
export type ColecaoId = string & { readonly __marca: 'ColecaoId' };

export class ColecaoIdInvalidoError extends ErroDominio {
  constructor(valor: string) {
    super(`Identificador de coleção inválido: "${valor}".`);
  }
}

export class ColecaoInvalidaError extends ErroDominio {}

export const ColecaoId = {
  de(valor: string): ColecaoId {
    const id = normalizarUuid(valor);
    if (id === null) throw new ColecaoIdInvalidoError(valor);
    return id as ColecaoId;
  },
};

export const TAMANHO_MAXIMO_TITULO_COLECAO = 120;

export interface PosicaoNaColecao {
  readonly indice: number;
  readonly anterior: Passagem | null;
  readonly proxima: Passagem | null;
}

/**
 * Coleção de passagens com um título (aggregate root, RF10). As passagens ficam na ordem em
 * que foram adicionadas, sem repetir a mesma; passagens diferentes podem se cruzar (Sl 34:9
 * e Sl 34:9–10). Independente de versão e de anotações. Imutável.
 */
export class Colecao {
  private constructor(
    readonly id: ColecaoId,
    readonly titulo: string,
    readonly passagens: readonly Passagem[],
    readonly criadoEm: Date,
    readonly atualizadoEm: Date,
  ) {}

  static nova(id: ColecaoId, titulo: string, agora: Date, passagens: readonly Passagem[] = []) {
    return Colecao.reconstituir(id, titulo, passagens, agora, agora);
  }

  /** Reconstitui uma coleção persistida; passagens repetidas ficam só na primeira posição. */
  static reconstituir(
    id: ColecaoId,
    titulo: string,
    passagens: readonly Passagem[],
    criadoEm: Date,
    atualizadoEm: Date,
  ): Colecao {
    if (Number.isNaN(criadoEm.getTime()) || Number.isNaN(atualizadoEm.getTime())) {
      throw new ColecaoInvalidaError('Data da coleção inválida.');
    }
    if (atualizadoEm < criadoEm) {
      throw new ColecaoInvalidaError('A coleção não pode ser atualizada antes de criada.');
    }
    return new Colecao(
      id,
      Colecao.validarTitulo(titulo),
      unicas(passagens),
      new Date(criadoEm),
      new Date(atualizadoEm),
    );
  }

  /** Título sem espaços nas pontas, não vazio e dentro do limite. */
  static validarTitulo(titulo: string): string {
    const limpo = titulo.trim().replace(/\s+/gu, ' ');
    if (!limpo) throw new ColecaoInvalidaError('Dê um título à coleção.');
    if (limpo.length > TAMANHO_MAXIMO_TITULO_COLECAO) {
      throw new ColecaoInvalidaError(
        `O título passa do limite de ${TAMANHO_MAXIMO_TITULO_COLECAO} caracteres.`,
      );
    }
    return limpo;
  }

  contem(passagem: Passagem): boolean {
    return this.passagens.some((p) => p.equals(passagem));
  }

  /**
   * RF10.7 — posição da passagem (0 = primeira) e as vizinhas na ordem da coleção, para ir
   * à anterior ou à próxima; `null` se a passagem não está na coleção.
   */
  posicaoDe(passagem: Passagem): PosicaoNaColecao | null {
    const indice = this.passagens.findIndex((p) => p.equals(passagem));
    if (indice < 0) return null;
    return {
      indice,
      anterior: this.passagens[indice - 1] ?? null,
      proxima: this.passagens[indice + 1] ?? null,
    };
  }

  renomear(titulo: string, agora: Date): Colecao {
    return this.com({ titulo: Colecao.validarTitulo(titulo) }, agora);
  }

  /** Acrescenta no fim; se já está na coleção, devolve a mesma coleção. */
  adicionar(passagem: Passagem, agora: Date): Colecao {
    return this.contem(passagem)
      ? this
      : this.com({ passagens: [...this.passagens, passagem] }, agora);
  }

  /** Tira a passagem; se não está na coleção, devolve a mesma coleção. */
  remover(passagem: Passagem, agora: Date): Colecao {
    if (!this.contem(passagem)) return this;
    return this.com({ passagens: this.passagens.filter((p) => !p.equals(passagem)) }, agora);
  }

  /**
   * Backup (UC11): junta com a mesma coleção vinda de outro aparelho. Nenhuma passagem é
   * perdida: as desta ficam na ordem e as que só a outra tem vão para o fim. O título é o
   * da editada por último. Sem nada novo, devolve esta mesma coleção.
   */
  juntarCom(outra: Colecao): Colecao {
    const novas = outra.passagens.filter((p) => !this.contem(p));
    const titulo = outra.atualizadoEm > this.atualizadoEm ? outra.titulo : this.titulo;
    if (novas.length === 0 && titulo === this.titulo) return this;
    const atualizadoEm =
      outra.atualizadoEm > this.atualizadoEm ? outra.atualizadoEm : this.atualizadoEm;
    return new Colecao(
      this.id,
      titulo,
      [...this.passagens, ...novas],
      this.criadoEm < outra.criadoEm ? this.criadoEm : outra.criadoEm,
      atualizadoEm,
    );
  }

  private com(
    mudancas: { titulo?: string; passagens?: readonly Passagem[] },
    agora: Date,
  ): Colecao {
    return new Colecao(
      this.id,
      mudancas.titulo ?? this.titulo,
      mudancas.passagens ?? this.passagens,
      this.criadoEm,
      agora < this.criadoEm ? this.criadoEm : new Date(agora),
    );
  }
}

function unicas(passagens: readonly Passagem[]): readonly Passagem[] {
  const vistas = new Set<string>();
  return passagens.filter((p) => {
    const chave = p.chave();
    if (vistas.has(chave)) return false;
    vistas.add(chave);
    return true;
  });
}
