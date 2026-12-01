import type { LivroImportado } from './TextoBiblicoRepository';

/** Conteúdo validado de um arquivo JSON de tradução enviado pelo leitor (BL-15). */
export interface ArquivoVersao {
  readonly livros: readonly LivroImportado[];
  readonly totalCapitulos: number;
  readonly totalVersiculos: number;
}

/**
 * Interpreta um arquivo JSON de tradução do leitor (BL-15) sem alterar o texto dos
 * versículos. Lança `ArquivoVersaoInvalidoError` se o arquivo não for válido.
 */
export interface LeitorArquivoVersao {
  ler(conteudo: string): ArquivoVersao;
}
