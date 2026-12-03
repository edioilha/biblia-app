import type { Canon, VersaoId } from '../../dominio/biblia';
import type { CatalogoVersoes, FonteVersao, ServicoBusca, TextoBiblicoRepository } from '../portas';
import { carregarVersao } from './carregarVersao';
import { doCatalogo } from './versoes';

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
