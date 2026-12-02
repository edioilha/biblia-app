import { Referencia, type Canon } from '../dominio/biblia';
import { ColecaoId, Passagem } from '../dominio/estudo';

/** Caminho da leitura: /ler/JHN/3 ou /ler/JHN/3/16 (HashRouter → #/ler/JHN/3, ADR 0009). */
export function caminhoLeitura(ref: Referencia): string {
  const base = `/ler/${ref.livro.valor}/${ref.capitulo}`;
  return ref.versiculo === null ? base : `${base}/${ref.versiculo}`;
}

/** Converte os parâmetros da rota em Referencia; `null` se não existir no cânon. */
export function referenciaDaRota(
  params: {
    livro?: string | undefined;
    capitulo?: string | undefined;
    versiculo?: string | undefined;
  },
  canon: Canon,
): Referencia | null {
  const { livro, capitulo, versiculo } = params;
  if (!livro || !capitulo || !/^\d+$/.test(capitulo) || (versiculo && !/^\d+$/.test(versiculo))) {
    return null;
  }
  try {
    return Referencia.deChave([livro, capitulo, versiculo].filter(Boolean).join('.'), canon);
  } catch {
    return null;
  }
}

/** UC14 — coleção aberta: /estudos/colecoes/<id> (fica sob Meus Estudos na navegação). */
export function caminhoColecao(id: string): string {
  return `/estudos/colecoes/${id}`;
}

/** RF10.7 — passagem aberta pela coleção, guardada na URL da leitura. */
export interface ContextoColecao {
  readonly id: ColecaoId;
  readonly passagem: Passagem;
}

/**
 * RF10.7 — leitura aberta pela coleção: /ler/PSA/34/9?colecao=<id>&p=PSA.34.9-10. A faixa
 * da coleção e o realce da passagem vêm desses parâmetros.
 */
export function caminhoNaColecao(id: ColecaoId, passagem: Passagem): string {
  const p = new URLSearchParams({ colecao: id, p: passagem.chave() });
  return `${caminhoLeitura(passagem.inicio)}?${p.toString()}`;
}

/** Inverso de `caminhoNaColecao` (só os parâmetros); `null` se ausentes ou inválidos. */
export function contextoColecaoDaUrl(
  params: URLSearchParams,
  canon: Canon,
): ContextoColecao | null {
  const id = params.get('colecao');
  const chave = params.get('p');
  if (!id || !chave) return null;
  try {
    return { id: ColecaoId.de(id), passagem: Passagem.deChave(chave, canon) };
  } catch {
    return null;
  }
}
