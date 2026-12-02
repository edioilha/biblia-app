import { Referencia, type Canon, type Livro } from '../biblia';
import { ErroDominio } from '../compartilhado/ErroDominio';

export class PassagemInvalidaError extends ErroDominio {}

// "JHN.1.1" ou "PSA.34.9-10".
const CHAVE = /^([^.]+\.\d+\.\d+)(?:-(\d+))?$/u;

/**
 * Um versículo ou um intervalo seguido de versículos dentro de um capítulo (Sl 34:9–10).
 * Independente de versão, como favoritos e anotações. Imutável. Chave de persistência:
 * "PSA.34.9" ou "PSA.34.9-10".
 */
export class Passagem {
  private constructor(
    /** Primeiro versículo (sempre com versículo). */
    readonly inicio: Referencia,
    /** Número do último versículo (igual ao do início quando é um só). */
    readonly ultimo: number,
  ) {}

  /** `ultimo` omitido = só o versículo de `inicio`. */
  static criar(inicio: Referencia, ultimo?: number): Passagem {
    const primeiro = inicio.versiculo;
    if (primeiro === null) {
      throw new PassagemInvalidaError(
        `A passagem exige um versículo; "${inicio.chave()}" é um capítulo.`,
      );
    }
    const fim = ultimo ?? primeiro;
    if (!Number.isInteger(fim) || fim < primeiro) {
      throw new PassagemInvalidaError(
        `O último versículo (${fim}) não pode vir antes do primeiro (${primeiro}).`,
      );
    }
    return new Passagem(inicio, fim);
  }

  /** Inverso de `chave()`. */
  static deChave(chave: string, canon: Canon): Passagem {
    const m = CHAVE.exec(chave);
    if (!m?.[1]) throw new PassagemInvalidaError(`Chave de passagem inválida: "${chave}".`);
    const inicio = Referencia.deChave(m[1], canon);
    return Passagem.criar(inicio, m[2] === undefined ? undefined : Number(m[2]));
  }

  get primeiro(): number {
    return this.inicio.versiculo ?? 0;
  }

  /** Referência do capítulo (sem versículo). */
  get capitulo(): Referencia {
    return this.inicio.doCapitulo();
  }

  get variosVersiculos(): boolean {
    return this.ultimo > this.primeiro;
  }

  chave(): string {
    const base = this.inicio.chave();
    return this.variosVersiculos ? `${base}-${this.ultimo}` : base;
  }

  /** "Salmos 34:9–10" ou "João 1:1". */
  formatar(livro: Livro): string {
    const base = this.inicio.formatar(livro);
    return this.variosVersiculos ? `${base}–${this.ultimo}` : base;
  }

  equals(outra: Passagem): boolean {
    return this.chave() === outra.chave();
  }
}
