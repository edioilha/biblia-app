import { Colecao, ColecaoId, type Passagem } from '../../dominio/estudo';
import type { ColecaoRepository, GeradorId, Relogio } from '../portas';

/** UC14 passo 1 / A1 — cria a coleção, já com a primeira passagem quando vem da leitura. */
export class CriarColecao {
  constructor(
    private readonly colecoes: ColecaoRepository,
    private readonly relogio: Relogio,
    private readonly gerador: GeradorId,
  ) {}

  async executar(titulo: string, passagem: Passagem | null = null): Promise<Colecao> {
    const nova = Colecao.nova(
      ColecaoId.de(this.gerador.novo()),
      titulo,
      this.relogio.agora(),
      passagem ? [passagem] : [],
    );
    await this.colecoes.salvar(nova);
    return nova;
  }
}
