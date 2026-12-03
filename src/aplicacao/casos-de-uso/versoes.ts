import { Versao, type VersaoId } from '../../dominio/biblia';
import { ErroAplicacao } from '../ErroAplicacao';
import type { CatalogoVersoes, MetadadosVersaoImportada, TextoBiblicoRepository } from '../portas';

export class VersaoForaDoCatalogoError extends ErroAplicacao {
  constructor(id: VersaoId) {
    super(`A versão ${id} não está no catálogo.`);
  }
}

export class VersaoNaoInstaladaError extends ErroAplicacao {
  constructor(versao: Versao) {
    super(`A versão ${versao.nome} não está instalada.`);
  }
}

export class VersaoNaoRemovivelError extends ErroAplicacao {
  constructor(versao: Versao) {
    super(`A versão ${versao.nome} vem com o app e não pode ser removida.`);
  }
}

/** Arquivo de tradução inválido, incompleto ou fora do cânon (BL-15). */
export class ArquivoVersaoInvalidoError extends ErroAplicacao {}

/** Sigla já ocupada por uma versão do catálogo ou já instalada (BL-15). */
export class VersaoJaExistenteError extends ErroAplicacao {}

/**
 * BL-16 — maior arquivo de tradução aceito (20 MB). Uma Bíblia completa em JSON tem ~4–6 MB;
 * o limite evita travar o navegador com um arquivo enorme.
 */
export const TAMANHO_MAXIMO_VERSAO = 20 * 1024 * 1024;

export const MENSAGEM_VERSAO_GRANDE =
  'O arquivo é grande demais para uma tradução (máximo de 20 MB).';

export function exigirTamanhoVersao(conteudo: string): void {
  if (conteudo.length > TAMANHO_MAXIMO_VERSAO) {
    throw new ArquivoVersaoInvalidoError(MENSAGEM_VERSAO_GRANDE);
  }
}

export function versaoImportada(meta: MetadadosVersaoImportada): Versao {
  return new Versao(meta.id, meta.nome, 0, 'Importada pelo leitor', '', false, 'arquivo local', 0);
}

export function doCatalogo(catalogo: CatalogoVersoes, id: VersaoId): Versao {
  const versao = catalogo.porId(id);
  if (!versao) throw new VersaoForaDoCatalogoError(id);
  return versao;
}

export async function resolverVersao(
  catalogo: CatalogoVersoes,
  texto: TextoBiblicoRepository,
  id: VersaoId,
): Promise<Versao> {
  const doCat = catalogo.porId(id);
  if (doCat) return doCat;
  const importada = (await texto.versoesImportadas()).find((v) => v.id === id);
  if (importada) return versaoImportada(importada);
  throw new VersaoForaDoCatalogoError(id);
}
