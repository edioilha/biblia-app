import type { RefObject } from 'react';
import { ID_PAINEL_CAPITULO } from '../../componentes/PainelCapitulo';

export function BotaoPainelEstudos({
  ref,
  aberto,
  onClick,
}: {
  ref: RefObject<HTMLButtonElement | null>;
  aberto: boolean;
  onClick: () => void;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label="Estudos do capítulo"
      title="Estudos do capítulo"
      aria-expanded={aberto}
      aria-controls={aberto ? ID_PAINEL_CAPITULO : undefined}
      onClick={onClick}
      className={`border-papel-borda hover:border-tinta-suave focus-visible:outline-primaria rounded-md border px-2 py-1.5 focus-visible:outline-2 ${aberto ? 'bg-stone-200' : 'bg-white'}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 5h16v14H4zM14 5v14M16.5 9h1.5M16.5 12h1.5M16.5 15h1.5" />
      </svg>
    </button>
  );
}
