import type { ReactNode } from 'react';

/**
 * Opção em forma de "chip": por baixo é um radio ou checkbox nativo (teclado e leitor de
 * tela de graça), escondido visualmente. O preenchimento vem do estado, não de
 * `peer-checked`: o WebKit (Safari) nem sempre redesenha o vizinho de um `:checked`.
 */
export function Chip({
  tipo,
  nome,
  marcado,
  onMudar,
  children,
}: {
  tipo: 'radio' | 'checkbox';
  nome: string;
  marcado: boolean;
  onMudar: (marcado: boolean) => void;
  children: ReactNode;
}) {
  return (
    <label className="relative inline-flex cursor-pointer">
      <input
        type={tipo}
        name={nome}
        checked={marcado}
        onChange={(e) => onMudar(e.target.checked)}
        className="peer sr-only"
      />
      <span
        className={`peer-focus-visible:outline-primaria rounded-full border px-3 py-1.5 text-sm whitespace-nowrap peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 hover:border-stone-400 ${
          marcado ? 'bg-tinta border-tinta text-sobre-tinta' : 'border-stone-300 bg-white'
        }`}
      >
        {children}
      </span>
    </label>
  );
}
