import { DadosDoLeitor, type ResumoImportacao, mesclarDados } from '../../dominio/backup';
import type { ArmazenamentoDadosLeitor, FormatoBackup } from '../portas';
import { type Totais, exigirTamanho } from './backup';

export interface PreviaImportacao {
  readonly exportadoEm: Date;
  /** O que o arquivo traz. */
  readonly totais: Totais;
  /** O que vai acontecer ao juntar com os dados atuais. */
  readonly resumo: ResumoImportacao;
}

/**
 * UC11 — Importar juntando (RF08.2): `analisar` lê e valida o arquivo e mostra o que
 * acontecerá; `executar` grava, numa transação. A regra de juntar está em `mesclarDados`.
 */
export class ImportarDados {
  constructor(
    private readonly armazenamento: ArmazenamentoDadosLeitor,
    private readonly formato: FormatoBackup,
  ) {}

  async analisar(conteudo: string): Promise<PreviaImportacao> {
    exigirTamanho(conteudo);
    const arquivo = this.formato.ler(conteudo);
    const { resumo } = mesclarDados(await this.armazenamento.ler(), arquivo.dados);
    return {
      exportadoEm: arquivo.exportadoEm,
      totais: DadosDoLeitor.totais(arquivo.dados),
      resumo,
    };
  }

  /** Junta de novo com os dados do momento (podem ter mudado desde a análise). */
  async executar(conteudo: string): Promise<ResumoImportacao> {
    exigirTamanho(conteudo);
    const arquivo = this.formato.ler(conteudo);
    const { alteracoes, resumo } = mesclarDados(await this.armazenamento.ler(), arquivo.dados);
    await this.armazenamento.aplicar(alteracoes);
    return resumo;
  }
}
