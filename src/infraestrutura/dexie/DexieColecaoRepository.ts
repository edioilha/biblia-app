import type { ColecaoRepository } from '../../aplicacao/portas';
import type { Canon } from '../../dominio/biblia';
import type { Colecao, ColecaoId } from '../../dominio/estudo';
import type { BancoApp, ColecaoRegistro } from './BancoApp';
import { colecaoDeRegistro, colecaoParaRegistro, ouNulo } from './mapeadores';

export class DexieColecaoRepository implements ColecaoRepository {
  constructor(
    private readonly db: BancoApp,
    private readonly canon: Canon,
  ) {}

  async todas(): Promise<Colecao[]> {
    const registros = await this.db.colecoes.toArray();
    return registros.flatMap((r) => this.paraDominio(r) ?? []);
  }

  async porId(id: ColecaoId): Promise<Colecao | null> {
    const registro = await this.db.colecoes.get(id);
    return registro ? this.paraDominio(registro) : null;
  }

  async salvar(c: Colecao): Promise<void> {
    await this.db.colecoes.put(colecaoParaRegistro(c));
  }

  async remover(id: ColecaoId): Promise<void> {
    await this.db.colecoes.delete(id);
  }

  private paraDominio(r: ColecaoRegistro): Colecao | null {
    return ouNulo(() => colecaoDeRegistro(r, this.canon));
  }
}
