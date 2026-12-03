import { DadosDoLeitor } from '../../dominio/backup';
import { DataLocal } from '../../dominio/planos';
import type { ArmazenamentoDadosLeitor, FormatoBackup, Relogio } from '../portas';
import type { Totais } from './backup';

export interface BackupExportado {
  /** Ex.: "biblia-app-backup-2026-11-24.json". */
  readonly nomeArquivo: string;
  readonly conteudo: string;
  readonly totais: Totais;
}

/** UC11 — Exportar: todos os dados do leitor num arquivo JSON (RF08.1). */
export class ExportarDados {
  constructor(
    private readonly armazenamento: ArmazenamentoDadosLeitor,
    private readonly formato: FormatoBackup,
    private readonly relogio: Relogio,
  ) {}

  async executar(): Promise<BackupExportado> {
    const agora = this.relogio.agora();
    const dados = await this.armazenamento.ler();
    return {
      nomeArquivo: `biblia-app-backup-${DataLocal.de(agora).paraIso()}.json`,
      conteudo: this.formato.serializar(dados, agora),
      totais: DadosDoLeitor.totais(dados),
    };
  }
}
