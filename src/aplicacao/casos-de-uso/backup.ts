import { ErroAplicacao } from '../ErroAplicacao';

/** Arquivo que não é um backup do app, de formato mais novo ou com dados inválidos. */
export class BackupInvalidoError extends ErroAplicacao {}

/**
 * BL-16 — maior arquivo de backup aceito (20 MB). Um backup real fica muito abaixo disso
 * (milhares de notas cabem em poucos MB); o limite evita travar o app com um arquivo enorme.
 */
export const TAMANHO_MAXIMO_BACKUP = 20 * 1024 * 1024;

export const MENSAGEM_BACKUP_GRANDE =
  'O arquivo é grande demais para um backup do Bíblia App (máximo de 20 MB).';

/** Recusa conteúdo acima do limite antes de interpretar o JSON. */
export function exigirTamanho(conteudo: string): void {
  // Em UTF-16 cada caractere tem ao menos 1 byte no arquivo: comparar o comprimento basta.
  if (conteudo.length > TAMANHO_MAXIMO_BACKUP)
    throw new BackupInvalidoError(MENSAGEM_BACKUP_GRANDE);
}

export interface Totais {
  readonly favoritos: number;
  readonly destaques: number;
  readonly anotacoes: number;
  readonly inscricoes: number;
  readonly colecoes: number;
}
