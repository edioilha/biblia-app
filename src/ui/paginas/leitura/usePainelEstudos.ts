import { useState, type RefObject } from 'react';

/**
 * BL-04 — painel "Estudos do capítulo": ao lado da página em telas largas, gaveta nas
 * menores. Continua aberto ao trocar de capítulo. `botao` recebe o foco ao fechar.
 */
export function usePainelEstudos(botao: RefObject<HTMLButtonElement | null>) {
  const [aberto, setAberto] = useState(false);
  const fechar = (devolverFoco = true) => {
    setAberto(false);
    if (devolverFoco) botao.current?.focus();
  };
  return {
    aberto,
    fechar,
    alternar: () => (aberto ? fechar() : setAberto(true)),
  };
}

export type PainelEstudos = ReturnType<typeof usePainelEstudos>;
