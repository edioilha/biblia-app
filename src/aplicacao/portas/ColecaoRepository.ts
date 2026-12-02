import type { Colecao, ColecaoId } from '../../dominio/estudo';

export interface ColecaoRepository {
  /** Todas as coleções (sem ordem definida). */
  todas(): Promise<Colecao[]>;
  porId(id: ColecaoId): Promise<Colecao | null>;
  salvar(colecao: Colecao): Promise<void>;
  remover(id: ColecaoId): Promise<void>;
}
