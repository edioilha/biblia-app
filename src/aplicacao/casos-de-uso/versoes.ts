import { Versao, VersaoId, type Canon } from '../../dominio/biblia';
import { Preferencias } from '../../dominio/preferencias';
import { ErroAplicacao } from '../ErroAplicacao';
import type {
  CatalogoVersoes,
  FonteVersao,
  LeitorArquivoVersao,
  LivroImportado,
  MetadadosVersaoImportada,
  PreferenciasRepository,
  ServicoBusca,
  TextoBiblicoRepository,
} from '../portas';
import { carregarVersao } from './carregarVersao';
import { primeiroCapitulo } from './ObterPosicaoInicial';

export class VersaoForaDoCatalogoError extends ErroAplicacao {
  constructor(id: VersaoId) {
    super(`A versão ${id} não está no catálogo.`);
  }
}

export class VersaoNaoInstaladaError extends ErroAplicacao {
  constructor(versao: Versao) {
    super(`A versão ${versao.nome} não está instalada.`);
  }
}

export class VersaoNaoRemovivelError extends ErroAplicacao {
  constructor(versao: Versao) {
    super(`A versão ${versao.nome} vem com o app e não pode ser removida.`);
  }
}

/** Arquivo de tradução inválido, incompleto ou fora do cânon (BL-15). */
export class ArquivoVersaoInvalidoError extends ErroAplicacao {}

/** Sigla já ocupada por uma versão do catálogo ou já instalada (BL-15). */
export class VersaoJaExistenteError extends ErroAplicacao {}

/**
 * BL-16 — maior arquivo de tradução aceito (20 MB). Uma Bíblia completa em JSON tem ~4–6 MB;
 * o limite evita travar o navegador com um arquivo enorme.
 */
export const TAMANHO_MAXIMO_VERSAO = 20 * 1024 * 1024;

export const MENSAGEM_VERSAO_GRANDE =
  'O arquivo é grande demais para uma tradução (máximo de 20 MB).';

const LIMITE_NOME_VERSAO = 100;

function exigirTamanhoVersao(conteudo: string): void {
  if (conteudo.length > TAMANHO_MAXIMO_VERSAO) {
    throw new ArquivoVersaoInvalidoError(MENSAGEM_VERSAO_GRANDE);
  }
}

function versaoImportada(meta: MetadadosVersaoImportada): Versao {
  return new Versao(meta.id, meta.nome, 0, 'Importada pelo leitor', '', false, 'arquivo local', 0);
}

function doCatalogo(catalogo: CatalogoVersoes, id: VersaoId): Versao {
  const versao = catalogo.porId(id);
  if (!versao) throw new VersaoForaDoCatalogoError(id);
  return versao;
}

async function resolverVersao(
  catalogo: CatalogoVersoes,
  texto: TextoBiblicoRepository,
  id: VersaoId,
): Promise<Versao> {
  const doCat = catalogo.porId(id);
  if (doCat) return doCat;
  const importada = (await texto.versoesImportadas()).find((v) => v.id === id);
  if (importada) return versaoImportada(importada);
  throw new VersaoForaDoCatalogoError(id);
}

/**
 * Versão em que o leitor lê, busca e marca (preferências). Sem preferência salva, ou se a
 * salva saiu do catálogo e não está entre as importadas, é a padrão.
 */
export class ObterVersaoAtiva {
  constructor(
    private readonly catalogo: CatalogoVersoes,
    private readonly preferencias: PreferenciasRepository,
    private readonly texto?: TextoBiblicoRepository,
  ) {}

  async executar(): Promise<Versao> {
    const prefs = await this.preferencias.obter();
    if (!prefs) return this.catalogo.padrao();
    const doCat = this.catalogo.porId(prefs.versaoAtiva);
    if (doCat) return doCat;
    if (this.texto) {
      const importada = (await this.texto.versoesImportadas()).find(
        (v) => v.id === prefs.versaoAtiva,
      );
      if (importada) return versaoImportada(importada);
    }
    return this.catalogo.padrao();
  }
}

export interface ItemVersao {
  readonly versao: Versao;
  readonly instalada: boolean;
  readonly ativa: boolean;
}

/** RF07.2 — versões do catálogo e importadas pelo leitor, com a situação de cada uma. */
export class ListarVersoes {
  constructor(
    private readonly catalogo: CatalogoVersoes,
    private readonly texto: TextoBiblicoRepository,
    private readonly versaoAtiva: ObterVersaoAtiva,
  ) {}

  async executar(): Promise<ItemVersao[]> {
    const [instaladas, importadas, ativa] = await Promise.all([
      this.texto.versoesInstaladas(),
      this.texto.versoesImportadas(),
      this.versaoAtiva.executar(),
    ]);
    const doCat = this.catalogo.todas();
    const idsCatalogo = new Set(doCat.map((v) => v.id));
    const itensCatalogo: ItemVersao[] = doCat.map((versao) => ({
      versao,
      instalada: instaladas.includes(versao.id),
      ativa: versao.id === ativa.id,
    }));
    const itensImportadas: ItemVersao[] = importadas
      .filter((meta) => !idsCatalogo.has(meta.id))
      .map((meta) => ({
        versao: versaoImportada(meta),
        instalada: true,
        ativa: meta.id === ativa.id,
      }));
    return [...itensCatalogo, ...itensImportadas];
  }
}

export type EtapaInstalacao = 'BAIXANDO' | 'IMPORTANDO' | 'INDEXANDO';

export interface ProgressoInstalacao {
  readonly etapa: EtapaInstalacao;
  /** Livros baixados (só na etapa BAIXANDO; nas outras, igual ao total). */
  readonly concluidos: number;
  readonly total: number;
}

/** Downloads simultâneos do biblia.data. */
const CONCORRENCIA_DOWNLOAD = 6;

/**
 * UC09 — Instalar versão: baixa os 66 livros (com progresso), valida e importa numa
 * transação, e monta o índice da busca. Em falha ou cancelamento (A1/A2), nada fica pela
 * metade: o texto importado e o índice são descartados.
 */
export class InstalarVersao {
  constructor(
    private readonly canon: Canon,
    private readonly catalogo: CatalogoVersoes,
    private readonly fonte: FonteVersao,
    private readonly texto: TextoBiblicoRepository,
    private readonly busca: ServicoBusca,
  ) {}

  async executar(
    id: VersaoId,
    {
      aoProgredir,
      sinal,
    }: { aoProgredir?: (p: ProgressoInstalacao) => void; sinal?: AbortSignal } = {},
  ): Promise<void> {
    const versao = doCatalogo(this.catalogo, id);
    if (await this.texto.possuiVersao(versao.id)) return;

    const livros = await carregarVersao(this.canon, this.fonte, versao.id, {
      concorrencia: CONCORRENCIA_DOWNLOAD,
      sinal,
      aoProgredir: (p) => aoProgredir?.({ etapa: 'BAIXANDO', ...p }),
    });
    const total = livros.length;
    try {
      sinal?.throwIfAborted();
      aoProgredir?.({ etapa: 'IMPORTANDO', concluidos: total, total });
      await this.texto.importar(versao.id, livros);
      sinal?.throwIfAborted();
      aoProgredir?.({ etapa: 'INDEXANDO', concluidos: total, total });
      await this.busca.preparar(versao.id);
      sinal?.throwIfAborted();
    } catch (erro) {
      await this.desfazer(versao.id);
      throw erro;
    }
  }

  private async desfazer(id: VersaoId): Promise<void> {
    await Promise.allSettled([this.texto.removerVersao(id), this.busca.descartar(id)]);
  }
}

/** UC10 — Trocar versão: muda a ativa; a posição de leitura fica (RF07.4). */
export class TrocarVersao {
  constructor(
    private readonly canon: Canon,
    private readonly catalogo: CatalogoVersoes,
    private readonly texto: TextoBiblicoRepository,
    private readonly preferencias: PreferenciasRepository,
  ) {}

  async executar(id: VersaoId): Promise<void> {
    const versao = await resolverVersao(this.catalogo, this.texto, id);
    if (!(await this.texto.possuiVersao(versao.id))) throw new VersaoNaoInstaladaError(versao);

    const prefs = await this.preferencias.obter();
    if (prefs?.versaoAtiva === versao.id) return;
    await this.preferencias.salvar(
      prefs
        ? prefs.comVersao(versao.id)
        : Preferencias.criar(versao.id, primeiroCapitulo(this.canon)),
    );
  }
}

/**
 * RF07.5 — Remover versão instalada. A padrão fica (ver `Versao.removivel`); se a removida
 * era a ativa, a padrão passa a ser a ativa. Destaques feitos na versão ficam guardados e
 * voltam se ela for instalada de novo (o texto é o mesmo).
 */
export class RemoverVersao {
  constructor(
    private readonly catalogo: CatalogoVersoes,
    private readonly texto: TextoBiblicoRepository,
    private readonly preferencias: PreferenciasRepository,
    private readonly busca: ServicoBusca,
  ) {}

  async executar(id: VersaoId): Promise<void> {
    const versao = await resolverVersao(this.catalogo, this.texto, id);
    if (!versao.removivel) throw new VersaoNaoRemovivelError(versao);

    const prefs = await this.preferencias.obter();
    if (prefs?.versaoAtiva === versao.id) {
      await this.preferencias.salvar(prefs.comVersao(this.catalogo.padrao().id));
    }
    await this.texto.removerVersao(versao.id);
    await this.busca.descartar(versao.id);
  }
}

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
