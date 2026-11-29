import { useEffect, useRef, type ReactNode } from 'react';
import type { Capitulo, Livro } from '../../dominio/biblia';
import {
  TextoDoCapitulo,
  type Anotacao,
  type Destaque,
  type MarcacoesDoCapitulo,
} from '../../dominio/estudo';
import { Markdown } from './markdown';
import { NOME_COR } from './nomesCores';

export const ID_PAINEL_CAPITULO = 'painel-capitulo';

/** Painel ao lado da página a partir desta largura; abaixo, gaveta no pé da tela. */
export const CONSULTA_PAINEL_LATERAL = '(width >= 68.75rem)';

/** BL-04 — a partir desta largura, o livro aberto ainda cabe com o painel ao lado. */
export const CONSULTA_LIVRO_COM_PAINEL = '(width >= 90rem)';

interface Props {
  capitulo: Capitulo;
  livro: Livro;
  marcacoes: MarcacoesDoCapitulo | null;
  /** Leva ao versículo na página (rola, marca e foca o número). */
  onIrPara: (versiculo: number) => void;
  /** UC06 A1 — editar a nota. */
  onEditarNota: (anotacao: Anotacao) => void;
  onFechar: () => void;
}

/**
 * BL-04 — "Estudos do capítulo": anotações, favoritos e destaques do capítulo aberto, na
 * ordem da página. Em telas largas (a partir de 1100 px) fica ao lado da página; nas
 * menores, numa gaveta no pé da tela. Tocar num item leva ao versículo.
 * Ao abrir, o foco vai para o título; Esc (com o foco no painel) e "Fechar" fecham.
 */
export function PainelCapitulo({
  capitulo,
  livro,
  marcacoes,
  onIrPara,
  onEditarNota,
  onFechar,
}: Props) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const painel = useRef<HTMLElement>(null);
  const fechar = useRef(onFechar);
  useEffect(() => {
    fechar.current = onFechar;
  });
  useEffect(() => {
    titulo.current?.focus({ preventScroll: true });
    // Esc só com o foco no painel: fora dele, Esc é das barras de ações e do painel Aa.
    const el = painel.current;
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      fechar.current();
    };
    el?.addEventListener('keydown', esc);
    return () => el?.removeEventListener('keydown', esc);
  }, []);

  const nome = (versiculo: number) => `${livro.abreviacao} ${capitulo.numero}:${versiculo}`;
  const textoDoVersiculo = (versiculo: number) => capitulo.versiculo(versiculo)?.texto ?? '';
  const texto = new TextoDoCapitulo(capitulo);

  const notas = marcacoes?.notas ?? [];
  const favoritos = [...(marcacoes?.favoritos ?? [])]
    .filter((f) => f.referencia.doCapitulo().equals(capitulo.referencia))
    .map((f) => f.referencia.versiculo ?? 0)
    .sort((a, b) => a - b);
  const destaques = marcacoes?.destaques ?? [];
  const vazio = notas.length + favoritos.length + destaques.length === 0;

  return (
    <aside
      id={ID_PAINEL_CAPITULO}
      ref={painel}
      aria-labelledby="titulo-painel-capitulo"
      className="largo:sticky largo:top-20 largo:bottom-auto largo:max-h-[calc(100dvh-6rem)] largo:self-start largo:rounded-lg largo:border largo:shadow-sm fixed inset-x-0 bottom-(--base-inferior) z-20 flex max-h-[min(60dvh,32rem)] flex-col rounded-t-xl border-t border-stone-300 bg-white font-sans text-sm shadow-[0_-8px_24px_rgb(0_0_0/0.12)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-stone-200 py-2 pr-2 pl-4">
        <h2
          ref={titulo}
          id="titulo-painel-capitulo"
          tabIndex={-1}
          className="font-semibold focus-visible:outline-none"
        >
          Estudos do capítulo
        </h2>
        <button
          type="button"
          onClick={onFechar}
          className="focus-visible:outline-primaria rounded-md px-2 py-1.5 font-medium text-stone-600 hover:bg-stone-100 focus-visible:outline-2"
        >
          Fechar
        </button>
      </div>

      <div className="flex flex-col gap-5 overflow-y-auto overscroll-contain px-4 py-4">
        {!marcacoes ? (
          <p className="text-stone-500">Carregando…</p>
        ) : vazio ? (
          <p className="text-stone-600">
            Nada marcado neste capítulo. Toque no número de um versículo para favoritar ou anotar,
            ou selecione um trecho para marcar.
          </p>
        ) : (
          <>
            <Grupo titulo="Anotações" total={notas.length}>
              {notas.map((n) => (
                <li key={n.anotacao.id} className="flex flex-col">
                  <IrPara rotulo={nome(n.versiculo)} onClick={() => onIrPara(n.versiculo)} />
                  <div className="conteudo-nota line-clamp-4 rounded-md border-l-4 border-amber-400/70 bg-stone-100 px-3 py-2 text-stone-700">
                    <Markdown texto={n.anotacao.conteudo} />
                  </div>
                  <button
                    type="button"
                    onClick={() => onEditarNota(n.anotacao)}
                    aria-label={`Editar nota em ${nome(n.versiculo)}`}
                    className="text-primaria focus-visible:outline-primaria self-start rounded-sm px-1 py-0.5 text-xs font-medium hover:underline focus-visible:outline-2"
                  >
                    Editar nota
                  </button>
                </li>
              ))}
            </Grupo>
            <Grupo titulo="Favoritos" total={favoritos.length}>
              {favoritos.map((v) => (
                <li key={v}>
                  <IrPara rotulo={nome(v)} onClick={() => onIrPara(v)}>
                    <Trecho>{textoDoVersiculo(v)}</Trecho>
                  </IrPara>
                </li>
              ))}
            </Grupo>
            <Grupo titulo="Destaques" total={destaques.length}>
              {destaques.map((d) => (
                <li key={d.id}>
                  <IrPara
                    rotulo={rotuloDestaque(d, livro, capitulo)}
                    detalhe={NOME_COR[d.cor]}
                    onClick={() => onIrPara(d.intervalo.inicio.numero)}
                  >
                    <Trecho>
                      <mark data-cor={d.cor} className="marca-texto cursor-auto!">
                        {texto.trecho(d.intervalo) || '…'}
                      </mark>
                    </Trecho>
                  </IrPara>
                </li>
              ))}
            </Grupo>
          </>
        )}
      </div>
    </aside>
  );
}

function Grupo({
  titulo,
  total,
  children,
}: {
  titulo: string;
  total: number;
  children: ReactNode;
}) {
  if (total === 0) return null;
  return (
    <section aria-label={`${titulo} (${total})`}>
      <h3 className="flex items-center gap-2 text-xs font-semibold tracking-wide text-stone-500 uppercase">
        {titulo}
        <span className="rounded-full bg-stone-200 px-2 py-0.5 font-medium text-stone-700 tabular-nums">
          {total}
        </span>
      </h3>
      <ul className="mt-1 flex flex-col gap-1">{children}</ul>
    </section>
  );
}

function IrPara({
  rotulo,
  detalhe,
  onClick,
  children,
}: {
  rotulo: string;
  detalhe?: string;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="focus-visible:outline-primaria -mx-2 block w-[calc(100%+1rem)] rounded-md px-2 py-2 text-left hover:bg-stone-50 focus-visible:outline-2"
    >
      <span className="flex items-baseline gap-2">
        <span className="font-semibold">{rotulo}</span>
        {detalhe && <span className="text-xs text-stone-500">{detalhe}</span>}
      </span>
      {children}
    </button>
  );
}

function Trecho({ children }: { children: ReactNode }) {
  return (
    <span className="mt-0.5 line-clamp-3 font-serif text-[0.95rem] leading-relaxed text-stone-800">
      {children}
    </span>
  );
}

/** "Jo 3:16" ou "Jo 3:16–17". */
function rotuloDestaque(d: Destaque, livro: Livro, capitulo: Capitulo): string {
  const { inicio, fim } = d.intervalo;
  const base = `${livro.abreviacao} ${capitulo.numero}:${inicio.numero}`;
  return fim.numero === inicio.numero ? base : `${base}–${fim.numero}`;
}
