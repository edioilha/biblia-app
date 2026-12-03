import type { Canon, VersaoId } from '../../dominio/biblia';
import { Preferencias } from '../../dominio/preferencias';
import type { CatalogoVersoes, PreferenciasRepository, TextoBiblicoRepository } from '../portas';
import { primeiroCapitulo } from './ObterPosicaoInicial';
import { VersaoNaoInstaladaError, resolverVersao } from './versoes';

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
