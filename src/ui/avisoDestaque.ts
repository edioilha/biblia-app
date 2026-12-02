/** Chave no localStorage para lembrar que o leitor já viu o aviso de destaques por versão. */
export const CHAVE_AVISO_DESTAQUE_VERSAO = 'biblia-app:aviso-destaque-versao';

export function avisoDestaqueVisto(): boolean {
  try {
    return localStorage.getItem(CHAVE_AVISO_DESTAQUE_VERSAO) === '1';
  } catch {
    return false;
  }
}

export function registrarAvisoDestaqueVisto(): void {
  try {
    localStorage.setItem(CHAVE_AVISO_DESTAQUE_VERSAO, '1');
  } catch {
    // Sem armazenamento local (ex.: modo privado): o aviso apenas volta na próxima sessão.
  }
}
