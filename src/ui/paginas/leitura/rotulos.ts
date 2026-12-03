import { Passagem, type Destaque, type IntervaloTexto } from '../../../dominio/estudo';

/** BL-04 — "Páginas 3–4 de 9", ou "Página 9 de 9" quando a última fica sozinha. */
export function rotuloPaginas(par: number, paginas: number): string {
  const primeira = 2 * par + 1;
  const ultima = Math.min(primeira + 1, paginas);
  return primeira === ultima
    ? `Página ${primeira} de ${paginas}`
    : `Páginas ${primeira}–${ultima} de ${paginas}`;
}

/**
 * UC14 A2 — versículos inteiros cobertos por um trecho. Se ele termina no começo de um
 * versículo (offset 0), esse versículo não entra.
 */
export function passagemDoIntervalo({ inicio, fim }: IntervaloTexto): Passagem {
  const ultimo = fim.offset === 0 && fim.numero > inicio.numero ? fim.numero - 1 : fim.numero;
  return Passagem.criar(inicio.versiculo, ultimo);
}

/** "João 3:16" ou "João 3:16–17". */
export function rotuloDestaque(d: Destaque, nomeLivro: string): string {
  const { inicio, fim } = d.intervalo;
  const base = `${nomeLivro} ${d.capitulo.capitulo}:${inicio.numero}`;
  return fim.numero === inicio.numero ? base : `${base}–${fim.numero}`;
}
