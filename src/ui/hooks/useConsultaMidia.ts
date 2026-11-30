import { useCallback, useSyncExternalStore } from 'react';

/** Se a media query vale agora (e acompanha a mudança). Sem `matchMedia` (testes): `false`. */
export function useConsultaMidia(consulta: string): boolean {
  const assinar = useCallback(
    (avisar: () => void) => {
      const lista = window.matchMedia?.(consulta);
      lista?.addEventListener('change', avisar);
      return () => lista?.removeEventListener('change', avisar);
    },
    [consulta],
  );
  return useSyncExternalStore(assinar, () => window.matchMedia?.(consulta).matches ?? false);
}
