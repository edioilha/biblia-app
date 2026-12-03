import type { VersaoId } from '../../dominio/biblia';
import type {
  CatalogoVersoes,
  PreferenciasRepository,
  ServicoBusca,
  TextoBiblicoRepository,
} from '../portas';
import { VersaoNaoRemovivelError, resolverVersao } from './versoes';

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
