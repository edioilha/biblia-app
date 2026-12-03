import type { Versao } from '../../dominio/biblia';
import type { CatalogoVersoes, TextoBiblicoRepository } from '../portas';
import { versaoImportada } from './versoes';
import type { ObterVersaoAtiva } from './ObterVersaoAtiva';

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
