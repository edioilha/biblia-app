import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Colecao } from '../../dominio/estudo';
import { useColecoes, useEditarColecoes } from '../hooks/useColecoes';
import { caminhoColecao } from '../rotas';
import { DialogoConfirmacao } from './DialogoConfirmacao';
import { DialogoTituloColecao } from './DialogoTituloColecao';
import { MenuAcoes } from './MenuAcoes';
import { MensagemErro } from './MensagemErro';

type Dialogo =
  | { tipo: 'criar' }
  | { tipo: 'renomear'; colecao: Colecao }
  | { tipo: 'excluir'; colecao: Colecao };

const textos = (n: number) => `${n} ${n === 1 ? 'texto' : 'textos'}`;

/**
 * UC14 — aba Coleções de Meus Estudos: lista as coleções (a editada por último primeiro) e
 * cria, renomeia ou exclui. Criar abre a coleção para adicionar os textos.
 */
export function PainelColecoes({ onAviso }: { onAviso: (mensagem: string) => void }) {
  const colecoes = useColecoes();
  const editar = useEditarColecoes();
  const navigate = useNavigate();
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  const fechar = () => {
    setDialogo(null);
    setErro(null);
  };
  const falhou = (e: unknown) =>
    setErro(`Não foi possível salvar. ${e instanceof Error ? e.message : ''}`.trim());
  const concluir = (mensagem: string) => {
    fechar();
    onAviso(mensagem);
    setTimeout(() => titulo.current?.focus(), 0);
  };

  const lista = colecoes.data;
  const status = !lista
    ? 'Carregando…'
    : lista.length === 0
      ? ''
      : `${lista.length} ${lista.length === 1 ? 'coleção' : 'coleções'}`;

  return (
    <>
      <div className="mt-4 flex min-h-8 items-center justify-between gap-2 border-b border-stone-300 pb-2">
        <h2 ref={titulo} tabIndex={-1} className="text-sm focus:outline-none">
          <span className="sr-only">Coleções. </span>
          <span role="status" className="text-stone-700">
            {status}
          </span>
        </h2>
        <button
          type="button"
          onClick={() => setDialogo({ tipo: 'criar' })}
          className="bg-primaria text-sobre-tinta focus-visible:outline-primaria rounded-md px-3 py-1.5 text-sm font-medium hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          + Nova coleção
        </button>
      </div>

      {colecoes.isError && (
        <MensagemErro pagina className="mt-4">
          Não foi possível carregar suas coleções.
        </MensagemErro>
      )}

      {lista?.length === 0 && (
        <div className="mt-8 rounded-lg border border-dashed border-stone-300 bg-white/60 px-5 py-6 text-center text-sm text-stone-600">
          <p>
            Nenhuma coleção ainda. Crie uma aqui e adicione os textos, ou, na leitura, toque num
            versículo (ou selecione um trecho) e escolha Adicionar à coleção.
          </p>
        </div>
      )}

      {lista && lista.length > 0 && (
        <ol aria-label="Coleções" className="divide-y divide-stone-200">
          {lista.map((c) => (
            <li key={c.id} className="flex items-start gap-1 py-1">
              <Link
                to={caminhoColecao(c.id)}
                className="focus-visible:outline-primaria -mx-2 min-w-0 flex-1 rounded-md px-2 py-2.5 hover:bg-stone-50 focus-visible:outline-2"
              >
                <span className="block truncate font-serif text-[1.05rem] font-semibold">
                  {c.titulo}
                </span>
                <span className="text-xs text-stone-500">
                  {textos(c.passagens.length)} · atualizada em{' '}
                  {c.atualizadoEm.toLocaleDateString('pt-BR')}
                </span>
              </Link>
              <div className="pt-1.5">
                <MenuAcoes
                  rotulo={`Ações de ${c.titulo}`}
                  acoes={[
                    {
                      rotulo: 'Renomear',
                      onSelecionar: () => setDialogo({ tipo: 'renomear', colecao: c }),
                    },
                    {
                      rotulo: 'Excluir coleção',
                      perigosa: true,
                      onSelecionar: () => setDialogo({ tipo: 'excluir', colecao: c }),
                    },
                  ]}
                />
              </div>
            </li>
          ))}
        </ol>
      )}

      {dialogo?.tipo === 'criar' && (
        <DialogoTituloColecao
          titulo="Nova coleção"
          confirmar="Criar"
          ocupado={editar.isPending}
          erro={erro}
          onSalvar={(t) =>
            editar.mutate(
              { tipo: 'criar', titulo: t },
              {
                onSuccess: (c) => {
                  fechar();
                  if (c) void navigate(caminhoColecao(c.id));
                },
                onError: falhou,
              },
            )
          }
          onFechar={fechar}
        />
      )}
      {dialogo?.tipo === 'renomear' && (
        <DialogoTituloColecao
          titulo="Renomear coleção"
          inicial={dialogo.colecao.titulo}
          confirmar="Salvar"
          ocupado={editar.isPending}
          erro={erro}
          onSalvar={(t) =>
            editar.mutate(
              { tipo: 'renomear', id: dialogo.colecao.id, titulo: t },
              {
                onSuccess: (c) => concluir(`Coleção renomeada: ${c?.titulo ?? t}.`),
                onError: falhou,
              },
            )
          }
          onFechar={fechar}
        />
      )}
      {dialogo?.tipo === 'excluir' && (
        <DialogoConfirmacao
          titulo="Excluir coleção?"
          mensagem={`A coleção ${dialogo.colecao.titulo} será apagada. Os textos, favoritos, destaques e anotações continuam na Bíblia.`}
          confirmar="Excluir coleção"
          ocupado={editar.isPending}
          erro={erro}
          onConfirmar={() =>
            editar.mutate(
              { tipo: 'excluir', id: dialogo.colecao.id },
              {
                onSuccess: () => concluir(`Coleção excluída: ${dialogo.colecao.titulo}.`),
                onError: falhou,
              },
            )
          }
          onFechar={fechar}
        />
      )}
    </>
  );
}
