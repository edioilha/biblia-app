import type { FonteVersao, LivroImportado } from '../../aplicacao/portas';
import type { CodigoLivro, VersaoId } from '../../dominio/biblia';

/**
 * Encaminha o carregamento para uma fonte específica da versão (ex.: arquivos estáticos
 * locais) ou para a fonte padrão (`biblia.data`) quando não houver fonte específica.
 */
export class FonteComposta implements FonteVersao {
  constructor(
    private readonly padrao: FonteVersao,
    private readonly porVersao: ReadonlyMap<VersaoId, FonteVersao>,
  ) {}

  carregarLivro(
    versao: VersaoId,
    livro: CodigoLivro,
    sinal?: AbortSignal,
  ): Promise<LivroImportado> {
    return (this.porVersao.get(versao) ?? this.padrao).carregarLivro(versao, livro, sinal);
  }
}
