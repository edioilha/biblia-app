import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { TAMANHO_MAXIMO_TITULO_COLECAO } from '../../dominio/estudo';
import { useDialogoModal } from '../hooks/useDialogoModal';

interface Props {
  /** Ex.: "Nova coleção" ou "Renomear coleção". */
  titulo: string;
  inicial?: string;
  /** Rótulo do botão que salva (ex.: "Criar"). */
  confirmar: string;
  ocupado: boolean;
  erro?: string | null | undefined;
  onSalvar: (titulo: string) => void;
  onFechar: () => void;
}

/** UC14 — título de uma coleção nova ou renomeada, em `<dialog>` modal. */
export function DialogoTituloColecao({
  titulo,
  inicial = '',
  confirmar,
  ocupado,
  erro,
  onSalvar,
  onFechar,
}: Props) {
  const dialogo = useDialogoModal(onFechar);
  const campo = useRef<HTMLInputElement>(null);
  const id = useId();
  const [valor, setValor] = useState(inicial);
  useEffect(() => campo.current?.select(), []);

  const vazio = !valor.trim();
  const salvar = (e: FormEvent) => {
    e.preventDefault();
    if (!vazio && !ocupado) onSalvar(valor);
  };

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg bg-white p-0 font-sans shadow-2xl backdrop:bg-black/30"
    >
      <form onSubmit={salvar} className="flex flex-col gap-3 p-5">
        <h2 id={`${id}-titulo`} className="text-lg font-semibold">
          {titulo}
        </h2>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Título
          <input
            ref={campo}
            type="text"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            maxLength={TAMANHO_MAXIMO_TITULO_COLECAO}
            autoComplete="off"
            enterKeyHint="done"
            placeholder="Ex.: Promessas de Deus"
            className="focus-visible:outline-primaria rounded-md border border-stone-300 px-3 py-2 text-base font-normal focus-visible:outline-2"
          />
        </label>
        {erro && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {erro}
          </p>
        )}
        <div className="mt-2 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className="focus-visible:outline-primaria rounded-md px-3 py-2 text-sm hover:bg-stone-100 focus-visible:outline-2"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={vazio || ocupado}
            className="bg-primaria text-sobre-tinta focus-visible:outline-primaria rounded-md px-4 py-2 text-sm font-medium hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
          >
            {confirmar}
          </button>
        </div>
      </form>
    </dialog>
  );
}
