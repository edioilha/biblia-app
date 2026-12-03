import type { ColecaoId } from '../../dominio/estudo';
import { ErroAplicacao } from '../ErroAplicacao';

export class ColecaoInexistenteError extends ErroAplicacao {
  constructor(id: ColecaoId) {
    super(`A coleção ${id} não existe (pode ter sido excluída).`);
  }
}
