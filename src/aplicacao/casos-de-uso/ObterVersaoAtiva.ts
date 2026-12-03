import type { Versao } from '../../dominio/biblia';
import type { CatalogoVersoes, PreferenciasRepository, TextoBiblicoRepository } from '../portas';
import { versaoImportada } from './versoes';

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
