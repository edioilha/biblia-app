import { useEffect, useRef, type ReactNode, type Ref } from 'react';

interface Props {
  id: string;
  /** Nome acessível da região. */
  rotuloRegiao: string;
  /** Texto curto à esquerda (ex.: "João 3:16"). */
  titulo: string;
  /** Move o foco para o primeiro botão ao abrir (não usar enquanto o leitor seleciona). */
  focarAoAbrir?: boolean;
  /** Faixa informativa opcional exibida logo acima da barra. */
  aviso?: ReactNode;
  onFechar: () => void;
  rotuloFechar: string;
  ref?: Ref<HTMLDivElement> | undefined;
  children: ReactNode;
}

/**
 * Base das barras de ações da leitura (versículo, seleção, destaque): fixa no rodapé em
 * qualquer tela, para não depender de posicionamento junto ao texto nem disputar espaço
 * com o menu nativo de seleção do celular. Fecha com Esc.
 */
export function BarraAcoes({
  id,
  rotuloRegiao,
  titulo,
  focarAoAbrir = true,
  aviso,
  onFechar,
  rotuloFechar,
  ref,
  children,
}: Props) {
  const avisoRef = useRef<HTMLDivElement>(null);
  const conteudo = useRef<HTMLDivElement>(null);
  const fechar = useRef(onFechar);
  useEffect(() => {
    fechar.current = onFechar;
  });

  // Clicar na barra (ou no aviso acima dela) não pode desfazer a seleção de texto (UC05).
  // Ouvinte nativo: só impede o efeito padrão do mouse; os botões continuam recebendo o clique.
  useEffect(() => {
    const elementos = [avisoRef.current, conteudo.current];
    const manterSelecao = (e: MouseEvent) => e.preventDefault();
    for (const el of elementos) el?.addEventListener('mousedown', manterSelecao);
    return () => {
      for (const el of elementos) el?.removeEventListener('mousedown', manterSelecao);
    };
  }, [aviso]);

  useEffect(() => {
    if (focarAoAbrir) conteudo.current?.querySelector('button')?.focus();
    function aoTeclar(e: KeyboardEvent) {
      if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      fechar.current();
    }
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [focarAoAbrir]);

  return (
    <div
      id={id}
      ref={ref}
      role="region"
      aria-label={rotuloRegiao}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 px-4 pb-[calc(var(--base-inferior)+1rem)]"
    >
      {aviso && (
        <div ref={avisoRef} className="pointer-events-auto w-full max-w-md">
          {aviso}
        </div>
      )}
      <div
        ref={conteudo}
        className="pointer-events-auto flex max-w-full items-center gap-0.5 rounded-full border border-stone-300 bg-white py-1.5 pr-1.5 pl-4 font-sans text-sm shadow-lg sm:gap-1"
      >
        <span className="mr-1 min-w-0 truncate font-serif font-semibold sm:mr-2">{titulo}</span>
        {children}
        <button
          type="button"
          onClick={onFechar}
          aria-label={rotuloFechar}
          className="focus-visible:outline-primaria flex size-9 shrink-0 items-center justify-center rounded-full text-lg hover:bg-stone-100 focus-visible:outline-2"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
    </div>
  );
}

/**
 * Botão das barras: ícone + texto. Em telas estreitas só o ícone aparece (o texto continua
 * sendo o nome acessível), para a barra caber no celular.
 */
export function BotaoBarra({
  onClick,
  icone,
  children,
  disabled,
}: {
  onClick: () => void;
  icone: ReactNode;
  children: ReactNode;
  disabled?: boolean | undefined;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="focus-visible:outline-primaria flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-2 whitespace-nowrap hover:bg-stone-100 focus-visible:outline-2 disabled:opacity-50 sm:px-3"
    >
      <span aria-hidden="true" className="flex size-5 items-center justify-center">
        {icone}
      </span>
      <span className="sr-only sm:not-sr-only">{children}</span>
    </button>
  );
}
