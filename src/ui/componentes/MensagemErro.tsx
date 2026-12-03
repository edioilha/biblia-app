import type { ReactNode } from 'react';

/**
 * Erro em destaque, anunciado pelo leitor de tela (`role="alert"`). Compacto nos diálogos;
 * `pagina` dá mais respiro no corpo das telas. A margem fica com quem usa (`className`).
 */
export function MensagemErro({
  children,
  pagina = false,
  className = '',
}: {
  children: ReactNode;
  pagina?: boolean;
  className?: string;
}) {
  return (
    <p
      role="alert"
      className={`rounded-md bg-red-50 text-sm text-red-800 ${pagina ? 'px-4 py-3' : 'px-3 py-2'} ${className}`}
    >
      {children}
    </p>
  );
}
