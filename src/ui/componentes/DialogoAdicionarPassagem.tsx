import { useEffect, useId, useRef, useState } from 'react';
import { CodigoLivro, Referencia, Testamento, type Livro } from '../../dominio/biblia';
import { Passagem, type Colecao } from '../../dominio/estudo';
import { useDependencias } from '../contexto/Dependencias';
import { useEditarColecoes, useTextoCapitulo } from '../hooks/useColecoes';
import { useDialogoModal } from '../hooks/useDialogoModal';

interface Props {
  /** A coleção como está agora (atualiza a cada passagem adicionada). */
  colecao: Colecao;
  onAviso: (mensagem: string) => void;
  onFechar: () => void;
}

const campo =
  'focus-visible:outline-primaria w-full rounded-md border border-stone-300 bg-white px-2 py-2 text-base focus-visible:outline-2';

/**
 * UC14 A1 — a partir da coleção: escolhe livro, capítulo e versículos (um só ou um
 * intervalo seguido), vê o texto e adiciona. O diálogo continua aberto para adicionar outras.
 */
export function DialogoAdicionarPassagem({ colecao, onAviso, onFechar }: Props) {
  const { canon } = useDependencias();
  const dialogo = useDialogoModal(onFechar);
  const primeiroCampo = useRef<HTMLSelectElement>(null);
  const id = useId();
  const editar = useEditarColecoes();

  // Começa no capítulo da última passagem da coleção (ou em Gênesis 1).
  const ultima = colecao.passagens.at(-1);
  const [livro, setLivro] = useState<Livro>(() =>
    canon.livro(ultima?.inicio.livro ?? CodigoLivro.de('GEN')),
  );
  const [capitulo, setCapitulo] = useState(ultima?.inicio.capitulo ?? 1);
  const [primeiro, setPrimeiro] = useState(1);
  const [ultimo, setUltimo] = useState(1);
  const [status, setStatus] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  useEffect(() => primeiroCampo.current?.focus(), []);

  const refCapitulo = Referencia.capitulo(livro, capitulo);
  const texto = useTextoCapitulo(refCapitulo);
  const versiculos = texto.data?.versiculos ?? [];
  const numeros = versiculos.map((v) => v.numero);

  const escolherCapitulo = (l: Livro, n: number) => {
    setLivro(l);
    setCapitulo(n);
    setPrimeiro(1);
    setUltimo(1);
    setStatus('');
  };

  const passagem = Passagem.criar(
    Referencia.versiculo(livro, capitulo, primeiro),
    Math.max(primeiro, ultimo),
  );
  const nome = passagem.formatar(livro);
  const jaTem = colecao.contem(passagem);
  const trecho = versiculos.filter((v) => v.numero >= primeiro && v.numero <= passagem.ultimo);

  const adicionar = () => {
    if (jaTem || editar.isPending || trecho.length === 0) return;
    editar.mutate(
      { tipo: 'adicionar', id: colecao.id, passagem },
      {
        onSuccess: () => {
          const mensagem = `${nome} adicionado.`;
          setErro(null);
          setStatus(mensagem);
          onAviso(mensagem);
        },
        onError: (e) =>
          setErro(`Não foi possível adicionar. ${e instanceof Error ? e.message : ''}`.trim()),
      },
    );
  };

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      className="editor-anotacao mx-auto mt-auto mb-0 w-full max-w-none rounded-t-xl bg-white p-0 font-sans shadow-2xl backdrop:bg-black/30 sm:m-auto sm:max-w-lg sm:rounded-lg"
    >
      <div className="flex flex-col gap-4 px-5 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)]">
        <div>
          <h2 id={`${id}-titulo`} className="text-lg font-semibold">
            Adicionar texto
          </h2>
          <p className="truncate text-sm text-stone-600">{colecao.titulo}</p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[2fr_1fr_1fr_1fr]">
          <label className="col-span-2 flex flex-col gap-1 text-sm font-medium sm:col-span-1">
            Livro
            <select
              ref={primeiroCampo}
              value={livro.codigo.valor}
              onChange={(e) => {
                const l = canon.livros().find((x) => x.codigo.valor === e.target.value);
                if (l) escolherCapitulo(l, 1);
              }}
              className={campo}
            >
              {[Testamento.ANTIGO, Testamento.NOVO].map((t) => (
                <optgroup
                  key={t}
                  label={t === Testamento.ANTIGO ? 'Antigo Testamento' : 'Novo Testamento'}
                >
                  {canon
                    .livros()
                    .filter((l) => l.testamento === t)
                    .map((l) => (
                      <option key={l.codigo.valor} value={l.codigo.valor}>
                        {l.nome}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="col-span-2 flex flex-col gap-1 text-sm font-medium sm:col-span-1">
            Capítulo
            <select
              value={capitulo}
              onChange={(e) => escolherCapitulo(livro, Number(e.target.value))}
              className={campo}
            >
              {Array.from({ length: livro.totalCapitulos }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Do versículo
            <select
              value={primeiro}
              disabled={numeros.length === 0}
              onChange={(e) => {
                const n = Number(e.target.value);
                setPrimeiro(n);
                setUltimo(n);
                setStatus('');
              }}
              className={campo}
            >
              {numeros.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Até o
            <select
              value={passagem.ultimo}
              disabled={numeros.length === 0}
              onChange={(e) => {
                setUltimo(Number(e.target.value));
                setStatus('');
              }}
              className={campo}
            >
              {numeros
                .filter((n) => n >= primeiro)
                .map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
            </select>
          </label>
        </div>

        <figure className="flex flex-col gap-1">
          <figcaption className="text-sm font-semibold">{nome}</figcaption>
          <blockquote className="max-h-40 overflow-y-auto rounded-md border-l-4 border-stone-300 bg-stone-100 px-3 py-2 font-serif leading-relaxed text-stone-800">
            {texto.isPending
              ? 'Carregando…'
              : trecho.length === 0
                ? 'Este capítulo não está disponível na versão ativa.'
                : trecho.map((v) => (
                    <span key={v.numero}>
                      <sup className="mr-0.5 font-sans text-xs text-stone-500">{v.numero}</sup>
                      {v.texto}{' '}
                    </span>
                  ))}
          </blockquote>
        </figure>

        <p role="status" className="min-h-5 text-sm text-stone-700">
          {jaTem && !status ? `${nome} já está na coleção.` : status}
        </p>
        {erro && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
            {erro}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className="focus-visible:outline-primaria rounded-md px-3 py-2 text-sm hover:bg-stone-100 focus-visible:outline-2"
          >
            Concluir
          </button>
          <button
            type="button"
            onClick={adicionar}
            disabled={jaTem || editar.isPending || trecho.length === 0}
            className="bg-primaria text-sobre-tinta focus-visible:outline-primaria rounded-md px-4 py-2 text-sm font-medium hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
          >
            Adicionar
          </button>
        </div>
      </div>
    </dialog>
  );
}
