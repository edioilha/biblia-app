import type { VersaoId } from '../../dominio/biblia';
import {
  Destaque,
  DestaqueId,
  Favorito,
  FavoritoId,
  type CorDestaque,
  type IntervaloTexto,
} from '../../dominio/estudo';
import { ErroAplicacao } from '../ErroAplicacao';
import type {
  DestaqueRepository,
  FavoritoRepository,
  GeradorId,
  Relogio,
  TextoBiblicoRepository,
} from '../portas';
import { contextoDestaques } from './contextoDestaques';

export class TrechoSemTextoError extends ErroAplicacao {
  constructor() {
    super('A seleção não tem texto para marcar.');
  }
}

/**
 * UC05 — Marcar texto (RF04.1–RF04.3, RF04.5): ajusta a seleção a palavras inteiras,
 * aplica a regra de sobreposição e favorita o versículo inicial caso ainda não seja
 * favorito (favoritos valem para todas as versões). Devolve o destaque resultante.
 */
export class MarcarTexto {
  constructor(
    private readonly texto: TextoBiblicoRepository,
    private readonly destaques: DestaqueRepository,
    private readonly favoritos: FavoritoRepository,
    private readonly relogio: Relogio,
    private readonly gerador: GeradorId,
  ) {}

  private deps() {
    return { texto: this.texto, destaques: this.destaques, gerador: this.gerador };
  }

  async executar(versao: VersaoId, selecao: IntervaloTexto, cor: CorDestaque): Promise<Destaque> {
    const { texto, regras, existentes } = await contextoDestaques(
      this.deps(),
      versao,
      selecao.capitulo,
    );
    const trecho = texto.ajustarAPalavras(selecao);
    if (!trecho) throw new TrechoSemTextoError();

    const agora = this.relogio.agora();
    const novo = Destaque.criar(DestaqueId.de(this.gerador.novo()), versao, trecho, cor, agora);
    const { destaque, alteracoes } = regras.aplicar(novo, existentes);
    await this.destaques.aplicar(alteracoes);

    const versiculo = trecho.inicio.versiculo;
    if (!(await this.favoritos.porReferencia(versiculo))) {
      await this.favoritos.salvar(
        Favorito.criar(FavoritoId.de(this.gerador.novo()), versiculo, agora),
      );
    }

    return destaque;
  }
}
