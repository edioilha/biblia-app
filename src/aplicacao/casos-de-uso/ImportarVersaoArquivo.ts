import { type Canon, type Versao, VersaoId } from '../../dominio/biblia';
import type {
  CatalogoVersoes,
  LeitorArquivoVersao,
  LivroImportado,
  ServicoBusca,
  TextoBiblicoRepository,
} from '../portas';
import {
  ArquivoVersaoInvalidoError,
  VersaoJaExistenteError,
  exigirTamanhoVersao,
  versaoImportada,
} from './versoes';

const LIMITE_NOME_VERSAO = 100;

export interface PreviaVersaoArquivo {
  readonly totalLivros: number;
  readonly totalCapitulos: number;
  readonly totalVersiculos: number;
}

export interface EntradaImportacaoVersao {
  readonly sigla: string;
  readonly nome: string;
  readonly conteudo: string;
}

/**
 * BL-15 — Importar tradução a partir de um arquivo JSON do leitor (armazenada apenas no
 * aparelho, sem alterar nenhum dado do texto). `analisar` valida e devolve os totais;
 * `executar` grava no IndexedDB e monta o índice de busca (tudo ou nada).
 */
export class ImportarVersaoArquivo {
  constructor(
    private readonly canon: Canon,
    private readonly catalogo: CatalogoVersoes,
    private readonly leitor: LeitorArquivoVersao,
    private readonly texto: TextoBiblicoRepository,
    private readonly busca: ServicoBusca,
  ) {}

  analisar(conteudo: string): PreviaVersaoArquivo {
    exigirTamanhoVersao(conteudo);
    const arquivo = this.leitor.ler(conteudo);
    this.validarLivros(arquivo.livros);
    return {
      totalLivros: arquivo.livros.length,
      totalCapitulos: arquivo.totalCapitulos,
      totalVersiculos: arquivo.totalVersiculos,
    };
  }

  async executar(entrada: EntradaImportacaoVersao): Promise<Versao> {
    exigirTamanhoVersao(entrada.conteudo);
    const id = VersaoId.de(entrada.sigla);
    const nome = entrada.nome.trim();
    if (!nome) throw new ArquivoVersaoInvalidoError('Informe um nome para a tradução.');
    if (nome.length > LIMITE_NOME_VERSAO) {
      throw new ArquivoVersaoInvalidoError(
        `O nome da tradução pode ter no máximo ${LIMITE_NOME_VERSAO} caracteres.`,
      );
    }
    if (this.catalogo.porId(id)) {
      throw new VersaoJaExistenteError(`A sigla ${id} já pertence a uma versão do catálogo.`);
    }
    if (await this.texto.possuiVersao(id)) {
      throw new VersaoJaExistenteError(
        `A versão ${id} já está instalada. Remova-a antes de importar de novo.`,
      );
    }

    const arquivo = this.leitor.ler(entrada.conteudo);
    this.validarLivros(arquivo.livros);

    try {
      await this.texto.importar(id, arquivo.livros, { nome });
      await this.busca.preparar(id);
    } catch (erro) {
      await Promise.allSettled([this.texto.removerVersao(id), this.busca.descartar(id)]);
      throw erro;
    }

    return versaoImportada({ id, nome });
  }

  private validarLivros(livros: readonly LivroImportado[]): void {
    const esperados = this.canon.livros();
    if (livros.length !== esperados.length) {
      throw new ArquivoVersaoInvalidoError(
        `O arquivo tem ${livros.length} livros; uma tradução completa precisa ter ${esperados.length}.`,
      );
    }
    for (let i = 0; i < esperados.length; i++) {
      const esperado = esperados[i];
      const atual = livros[i];
      if (!esperado || !atual) continue;
      if (
        atual.livro.valor !== esperado.codigo.valor ||
        atual.capitulos.length !== esperado.totalCapitulos
      ) {
        throw new ArquivoVersaoInvalidoError(
          `Livro ${esperado.nome} (${esperado.codigo.valor}) inválido: ` +
            `esperados ${esperado.totalCapitulos} capítulos.`,
        );
      }
    }
  }
}
