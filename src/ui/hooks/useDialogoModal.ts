import { useEffect, useRef } from 'react';

/**
 * Abre o `<dialog>` como modal ao montar (foco preso e Esc nativos) e chama `onFechar`
 * quando ele fecha por qualquer caminho. O componente fica montado só enquanto aberto.
 */
export function useDialogoModal(onFechar: () => void) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const fechar = useRef(onFechar);
  useEffect(() => {
    fechar.current = onFechar;
  });

  useEffect(() => {
    const el = dialogo.current;
    if (!el) return;
    el.showModal();
    const aoFechar = () => fechar.current();
    el.addEventListener('close', aoFechar);
    return () => el.removeEventListener('close', aoFechar);
  }, []);

  return dialogo;
}
