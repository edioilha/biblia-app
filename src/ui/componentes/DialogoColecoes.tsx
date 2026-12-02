import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { TAMANHO_MAXIMO_TITULO_COLECAO, type Colecao, type Passagem } from '../../dominio/estudo';
import { useColecoes, useEditarColecoes } from '../hooks/useColecoes';
import { useDialogoModal } from '../hooks/useDialogoModal';

interface Props {
  passagem: Passagem;
  /** Ex.: "Salmos 34:9–10". */
  nome: string;
  /** Mensagem para o leitor de tela da página (ex.: "Adicionado a Fé"). */
  onAviso: (mensagem: string) => void;
  onFechar: () => void;
}

/**
 * UC14 A2 — a partir da leitura: marca em quais coleções a passagem está (marcar adiciona,
 * desmarcar tira) ou cria uma coleção nova já com ela. Cada toque grava na hora.
 */
export function DialogoColecoes({ passagem, nome, onAviso, onFechar }: Props) {
  const dialogo = useDialogoModal(onFechar);
  const concluir = useRef<HTMLButtonElement>(null);
  const id = useId();
  const colecoes = useColecoes();
  const editar = useEditarColecoes();
  const [titulo, setTitulo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [status, setStatus] = useState('');

  const lista = colecoes.data;
  // Sem coleções, o foco vai direto para o título da nova.
  const campo = useRef<HTMLInputElement>(null);
  const focou = useRef(false);
  useEffect(() => {
    if (focou.current || !lista) return;
    focou.current = true;
    (lista.length === 0 ? campo.current : concluir.current)?.focus();
  }, [lista]);

  const falhou = (e: unknown) =>
    setErro(`Não foi possível salvar. ${e instanceof Error ? e.message : ''}`.trim());
  const avisar = (mensagem: string) => {
    setErro(null);
    setStatus(mensagem);
    onAviso(mensagem);
  };

  const alternar = (c: Colecao) => {
    if (editar.isPending) return;
    const tem = c.contem(passagem);
    editar.mutate(
      { tipo: tem ? 'remover' : 'adicionar', id: c.id, passagem },
      {
        onSuccess: () =>
          avisar(tem ? `${nome} removido de ${c.titulo}.` : `${nome} adicionado a ${c.titulo}.`),
        onError: falhou,
      },
    );
  };

  const criar = (e: FormEvent) => {
    e.preventDefault();
    if (!titulo.trim() || editar.isPending) return;
    editar.mutate(
      { tipo: 'criar', titulo, passagem },
      {
        onSuccess: (c) => {
          setTitulo('');
          avisar(`Coleção ${c?.titulo ?? ''} criada com ${nome}.`);
        },
        onError: falhou,
      },
    );
  };

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      aria-describedby={`${id}-passagem`}
      className="editor-anotacao mx-auto mt-auto mb-0 w-full max-w-none rounded-t-xl bg-white p-0 font-sans shadow-2xl backdrop:bg-black/30 sm:m-auto sm:max-w-md sm:rounded-lg"
    >
      <div className="flex flex-col gap-4 px-5 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
        <div>
          <h2 id={`${id}-titulo`} className="text-lg font-semibold">
            Adicionar à coleção
          </h2>
          <p id={`${id}-passagem`} className="font-serif text-stone-700">
            {nome}
          </p>
        </div>

        {lista === undefined ? (
          <p className="text-sm text-stone-600">Carregando…</p>
        ) : lista.length === 0 ? (
          <p className="text-sm text-stone-600">Você ainda não tem coleções. Crie a primeira:</p>
        ) : (
          <fieldset className="flex max-h-[40dvh] flex-col gap-1 overflow-y-auto">
            <legend className="sr-only">Coleções</legend>
            {lista.map((c) => {
              const tem = c.contem(passagem);
              return (
                <label
                  key={c.id}
                  className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-stone-100"
                >
                  <input
                    type="checkbox"
                    checked={tem}
                    disabled={editar.isPending}
                    onChange={() => alternar(c)}
                    className="size-4 shrink-0"
                  />
                  <span className="min-w-0 flex-1 truncate">{c.titulo}</span>
                  <span className="shrink-0 text-xs text-stone-500 tabular-nums">
                    {c.passagens.length}
                  </span>
                </label>
              );
            })}
          </fieldset>
        )}

        <form onSubmit={criar} className="flex flex-col gap-1">
          <label htmlFor={`${id}-nova`} className="text-sm font-medium">
            Nova coleção
          </label>
          <div className="flex gap-2">
            <input
              id={`${id}-nova`}
              ref={campo}
              type="text"
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={TAMANHO_MAXIMO_TITULO_COLECAO}
              autoComplete="off"
              enterKeyHint="done"
              placeholder="Título"
              className="focus-visible:outline-primaria min-w-0 flex-1 rounded-md border border-stone-300 px-3 py-2 text-base focus-visible:outline-2"
            />
            <button
              type="submit"
              disabled={!titulo.trim() || editar.isPending}
              className="focus-visible:outline-primaria shrink-0 rounded-md border border-stone-300 px-3 py-2 text-sm font-medium hover:bg-stone-100 focus-visible:outline-2 disabled:opacity-50"
            >
              Criar
            </button>
          </div>
        </form>

        <p role="status" className="min-h-5 text-sm text-stone-700">
          {status}
        </p>
        {erro && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {erro}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            ref={concluir}
            onClick={() => dialogo.current?.close()}
            className="bg-primaria text-sobre-tinta focus-visible:outline-primaria rounded-md px-4 py-2 text-sm font-medium hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            Concluir
          </button>
        </div>
      </div>
    </dialog>
  );
}
