import { useEffect, useRef, type RefObject } from 'react';

/**
 * Abre o `<dialog>` como modal ao montar (foco preso e Esc nativos) e chama `onFechar`
 * quando ele fecha por qualquer caminho. O componente fica montado só enquanto aberto.
 * `focoInicial`: elemento que recebe o foco logo depois de abrir (o `autoFocus` do React
 * rodaria antes do `showModal`).
 */
export function useDialogoModal(onFechar: () => void, focoInicial?: RefObject<HTMLElement | null>) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const fechar = useRef(onFechar);
  useEffect(() => {
    fechar.current = onFechar;
  });

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    el.showModal();
    focoInicial?.current?.focus();
    const aoFechar = () => fechar.current();
    el.addEventListener('close', aoFechar);
    return () => el.removeEventListener('close', aoFechar);
    // Só ao montar: a ref de foco é estável.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return dialogo;
}
