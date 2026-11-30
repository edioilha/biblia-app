import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

export interface LivroAberto {
  /** Par de páginas visível, a partir de 0. */
  par: number;
  /** Quantos pares de páginas o capítulo ocupa. */
  pares: number;
  /** Quantas páginas (colunas) o capítulo ocupa. */
  paginas: number;
  avancar: () => void;
  voltar: () => void;
  /** No próximo capítulo exibido, abrir no último par (ao voltar folheando). */
  abrirNoFim: () => void;
  /** Mostra o par onde está o elemento. */
  revelar: (el: Element) => void;
}

/**
 * BL-04 — livro aberto. Devolve a ref do texto em colunas e o estado. O capítulo é
 * diagramado em colunas de altura fixa (CSS multi-column, `.texto-colunas`); cada coluna é
 * uma página e a moldura (`.colunas-livro`) mostra duas por vez. Folhear é deslocar as
 * colunas de par em par.
 *
 * O par acompanha o foco: Tab até um versículo de outra página, ou foco posto por código,
 * leva a ele. Se o navegador rolar a moldura (foco, seleção arrastada, `scrollIntoView`),
 * a rolagem é desfeita e o livro folheia até o elemento em foco. Ao trocar de capítulo, abre no primeiro par (ou no último, ao voltar folheando).
 */
export function useLivroAberto(
  ativo: boolean,
  chaveCapitulo: string | null,
): [refColunas: RefObject<HTMLDivElement | null>, livro: LivroAberto] {
  const refColunas = useRef<HTMLDivElement>(null);
  const [par, setPar] = useState(0);
  const [paginas, setPaginas] = useState(1);
  const parAtual = useRef(0);
  const noFim = useRef(false);

  const medir = useCallback(() => {
    const el = refColunas.current;
    if (!el) return null;
    const vao = parseFloat(getComputedStyle(el).columnGap) || 0;
    const passo = el.clientWidth + vao;
    const largura = (el.clientWidth - vao) / 2 + vao;
    const colunas = largura > 0 ? Math.max(1, Math.round((el.scrollWidth + vao) / largura)) : 1;
    return { el, passo, colunas, pares: Math.ceil(colunas / 2) };
  }, []);

  const irPara = useCallback(
    (alvo: number) => {
      const m = medir();
      if (!m) return;
      const p = Math.min(Math.max(0, alvo), m.pares - 1);
      parAtual.current = p;
      setPar(p);
      setPaginas(m.colunas);
      // Desloca as colunas em vez de rolar: a rolagem para no fim do texto e, com número
      // ímpar de páginas, deixaria o último par desalinhado.
      m.el.style.transform = `translateX(${-p * m.passo}px)`;
      if (m.el.parentElement) m.el.parentElement.scrollLeft = 0;
    },
    [medir],
  );

  const revelar = useCallback(
    (alvo: Element) => {
      const m = medir();
      if (!m || !m.el.contains(alvo) || m.passo <= 0) return;
      // O retângulo das colunas já vem deslocado: a diferença é a posição no texto corrido.
      const x = alvo.getBoundingClientRect().left - m.el.getBoundingClientRect().left;
      irPara(Math.floor(x / m.passo));
    },
    [medir, irPara],
  );

  // Troca de capítulo: primeiro par, ou o último ao voltar folheando. Layout effect: roda
  // antes do efeito da página que revela o versículo em foco (UC02).
  useLayoutEffect(() => {
    if (!ativo) return;
    window.scrollTo?.({ top: 0 });
    irPara(noFim.current ? Number.MAX_SAFE_INTEGER : 0);
    noFim.current = false;
  }, [ativo, chaveCapitulo, irPara]);

  // Remede quando o tamanho, o texto (marcações, notas) ou a aparência (fonte, tamanho) mudam.
  useEffect(() => {
    const el = refColunas.current;
    if (!ativo || !el) return;
    const remedir = () => irPara(parAtual.current);
    const tamanho = new ResizeObserver(remedir);
    tamanho.observe(el);
    const conteudo = new MutationObserver(remedir);
    conteudo.observe(el, { childList: true, subtree: true, characterData: true });
    const aparencia = new MutationObserver(remedir);
    aparencia.observe(document.documentElement, { attributes: true });
    void document.fonts?.ready.then(remedir);

    const aoFocar = (e: FocusEvent) => {
      if (e.target instanceof Element) revelar(e.target);
    };
    // O navegador rola a moldura para mostrar o foco ou a seleção: desfaz e folheia.
    const moldura = el.parentElement;
    const aoRolar = () => {
      if (!moldura || moldura.scrollLeft === 0) return;
      moldura.scrollLeft = 0;
      if (document.activeElement) revelar(document.activeElement);
    };
    el.addEventListener('focusin', aoFocar);
    moldura?.addEventListener('scroll', aoRolar);
    return () => {
      tamanho.disconnect();
      conteudo.disconnect();
      aparencia.disconnect();
      el.removeEventListener('focusin', aoFocar);
      moldura?.removeEventListener('scroll', aoRolar);
    };
  }, [ativo, irPara, medir, revelar]);

  const pares = Math.ceil(paginas / 2);
  return [
    refColunas,
    {
      par,
      pares,
      paginas,
      avancar: () => irPara(parAtual.current + 1),
      voltar: () => irPara(parAtual.current - 1),
      abrirNoFim: () => {
        noFim.current = true;
      },
      revelar,
    },
  ];
}
