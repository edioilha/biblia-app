import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  MENSAGEM_VERSAO_GRANDE,
  TAMANHO_MAXIMO_VERSAO,
  type PreviaVersaoArquivo,
} from '../../aplicacao/casos-de-uso';
import { useAnalisarVersaoArquivo, useImportarVersaoArquivo } from '../hooks/useVersoes';

const classeBotao =
  'focus-visible:outline-primaria flex items-center gap-1.5 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm hover:bg-stone-50 focus-visible:outline-2 disabled:opacity-50';

const classeCampo =
  'focus-visible:outline-primaria mt-1 w-full rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm focus-visible:outline-2';

const NOMES_SUGERIDOS: Readonly<Record<string, string>> = {
  ARC: 'Almeida Revista e Corrigida',
  ARA: 'Almeida Revista e Atualizada',
  ACF: 'Almeida Corrigida Fiel',
  NVI: 'Nova Versão Internacional',
  NAA: 'Nova Almeida Atualizada',
  NVT: 'Nova Versão Transformadora',
  NTLH: 'Nova Tradução na Linguagem de Hoje',
  KJA: 'King James Atualizada',
  BJ: 'Bíblia de Jerusalém',
};

function sugerirMetadados(nomeArquivo: string): { sigla: string; nome: string } {
  const base = nomeArquivo.replace(/\.[^.]+$/u, '');
  const limpa = base
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/gu, '')
    .replace(/^[0-9]+/u, '')
    .slice(0, 16);
  const sigla = limpa.length >= 2 ? limpa : '';
  const nome = (sigla && NOMES_SUGERIDOS[sigla]) || sigla;
  return { sigla, nome };
}

type Estado =
  | {
      fase: 'previa';
      conteudo: string;
      previa: PreviaVersaoArquivo;
      siglaInicial: string;
      nomeInicial: string;
    }
  | { fase: 'erro'; mensagem: string };

const mensagemDe = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * BL-15 — Importar tradução a partir de um arquivo JSON do aparelho.
 * O texto fica salvo apenas no IndexedDB deste navegador (uso pessoal offline).
 */
export function ImportarVersao({ onAviso }: { onAviso: (mensagem: string) => void }) {
  const analisar = useAnalisarVersaoArquivo();
  const importar = useImportarVersaoArquivo();
  const arquivo = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<Estado | null>(null);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const aoEscolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const escolhido = e.target.files?.[0];
    e.target.value = '';
    if (!escolhido) return;
    setErroEnvio(null);

    if (escolhido.size > TAMANHO_MAXIMO_VERSAO) {
      setEstado({ fase: 'erro', mensagem: MENSAGEM_VERSAO_GRANDE });
      return;
    }

    let conteudo: string;
    try {
      conteudo = await escolhido.text();
    } catch (erro) {
      setEstado({ fase: 'erro', mensagem: mensagemDe(erro) });
      return;
    }

    const { sigla, nome } = sugerirMetadados(escolhido.name);
    analisar.mutate(conteudo, {
      onSuccess: (previa) =>
        setEstado({
          fase: 'previa',
          conteudo,
          previa,
          siglaInicial: sigla,
          nomeInicial: nome,
        }),
      onError: (erro) => setEstado({ fase: 'erro', mensagem: mensagemDe(erro) }),
    });
  };

  const confirmar = (sigla: string, nome: string, conteudo: string) => {
    setErroEnvio(null);
    importar.mutate(
      { sigla, nome, conteudo },
      {
        onSuccess: (versao) => {
          setEstado(null);
          onAviso(`${versao.nome} importada.`);
        },
        onError: (erro) => setErroEnvio(mensagemDe(erro)),
      },
    );
  };

  return (
    <div>
      <button
        type="button"
        className={classeBotao}
        onClick={() => arquivo.current?.click()}
        disabled={analisar.isPending || importar.isPending}
      >
        <span aria-hidden="true">⇧</span> Importar arquivo
      </button>
      <input
        ref={arquivo}
        type="file"
        accept=".json,application/json"
        className="hidden"
        aria-label="Arquivo de tradução"
        onChange={(e) => void aoEscolher(e)}
      />
      {estado && (
        <DialogoImportarVersao
          estado={estado}
          ocupado={importar.isPending}
          erroEnvio={erroEnvio}
          onConfirmar={confirmar}
          onFechar={() => {
            if (!importar.isPending) {
              setErroEnvio(null);
              setEstado(null);
            }
          }}
        />
      )}
    </div>
  );
}

function DialogoImportarVersao({
  estado,
  ocupado,
  erroEnvio,
  onConfirmar,
  onFechar,
}: {
  estado: Estado;
  ocupado: boolean;
  erroEnvio: string | null;
  onConfirmar: (sigla: string, nome: string, conteudo: string) => void;
  onFechar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const cancelarBotao = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [sigla, setSigla] = useState(estado.fase === 'previa' ? estado.siglaInicial : '');
  const [nome, setNome] = useState(estado.fase === 'previa' ? estado.nomeInicial : '');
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

  useEffect(() => {
    if (estado.fase === 'erro') cancelarBotao.current?.focus();
  }, [estado.fase]);

  const aoEnviar = (e: FormEvent) => {
    e.preventDefault();
    if (estado.fase === 'previa') onConfirmar(sigla, nome, estado.conteudo);
  };

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={`${id}-titulo`}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg bg-white p-0 font-sans shadow-2xl backdrop:bg-black/30"
    >
      <div className="flex flex-col gap-3 p-5">
        <h2 id={`${id}-titulo`} className="text-lg font-semibold">
          {estado.fase === 'previa' ? 'Importar tradução' : 'Não foi possível importar'}
        </h2>

        {estado.fase === 'previa' ? (
          <form onSubmit={aoEnviar} className="flex flex-col gap-3">
            <p className="text-sm text-stone-700">
              {estado.previa.totalLivros} livros ·{' '}
              {estado.previa.totalCapitulos.toLocaleString('pt-BR')} capítulos ·{' '}
              {estado.previa.totalVersiculos.toLocaleString('pt-BR')} versículos.
            </p>
            <p className="text-xs text-stone-600">
              A tradução fica salva apenas neste aparelho, para uso pessoal offline.
            </p>

            <div>
              <label htmlFor={`${id}-sigla`} className="block text-sm font-medium text-stone-800">
                Sigla
              </label>
              <input
                id={`${id}-sigla`}
                type="text"
                value={sigla}
                onChange={(e) => setSigla(e.target.value.toUpperCase())}
                maxLength={16}
                required
                disabled={ocupado}
                placeholder="Ex.: ARC"
                className={classeCampo}
              />
            </div>

            <div>
              <label htmlFor={`${id}-nome`} className="block text-sm font-medium text-stone-800">
                Nome da tradução
              </label>
              <input
                id={`${id}-nome`}
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                maxLength={100}
                required
                disabled={ocupado}
                placeholder="Ex.: Almeida Revista e Corrigida"
                className={classeCampo}
              />
            </div>

            {erroEnvio && (
              <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
                {erroEnvio}
              </p>
            )}

            <div className="mt-2 flex justify-end gap-2">
              <button
                type="button"
                ref={cancelarBotao}
                disabled={ocupado}
                onClick={() => dialogo.current?.close()}
                className="focus-visible:outline-primaria rounded-md px-3 py-2 text-sm hover:bg-stone-100 focus-visible:outline-2 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={ocupado}
                className="bg-tinta text-sobre-tinta focus-visible:outline-primaria rounded-md px-3 py-2 text-sm font-medium hover:bg-stone-800 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
              >
                {ocupado ? 'Importando…' : 'Importar'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800">
              {estado.mensagem}
            </p>
            <div className="mt-2 flex justify-end">
              <button
                type="button"
                ref={cancelarBotao}
                onClick={() => dialogo.current?.close()}
                className="focus-visible:outline-primaria rounded-md px-3 py-2 text-sm hover:bg-stone-100 focus-visible:outline-2"
              >
                Fechar
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
