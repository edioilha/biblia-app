import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { ItemColecao } from '../../aplicacao/casos-de-uso';
import { ColecaoId, type Passagem } from '../../dominio/estudo';
import { BarraSuperior } from '../componentes/BarraSuperior';
import { DialogoAdicionarPassagem } from '../componentes/DialogoAdicionarPassagem';
import { DialogoConfirmacao } from '../componentes/DialogoConfirmacao';
import { DialogoTituloColecao } from '../componentes/DialogoTituloColecao';
import { MenuAcoes } from '../componentes/MenuAcoes';
import { useDependencias } from '../contexto/Dependencias';
import { useColecao, useEditarColecoes } from '../hooks/useColecoes';
import { caminhoEstudos } from '../parametrosEstudos';
import { caminhoNaColecao } from '../rotas';

const textos = (n: number) => `${n} ${n === 1 ? 'texto' : 'textos'}`;
const VOLTAR = caminhoEstudos({ aba: 'COLECOES' });

/** UC14 — coleção aberta (rota /estudos/colecoes/:id). */
export function ColecaoPage() {
  const { id = '' } = useParams();
  const colecaoId = idDaRota(id);
  return (
    <>
      <BarraSuperior />
      <main className="mx-auto max-w-3xl px-4 py-6 font-sans sm:py-8">
        <Link to={VOLTAR} className="text-primaria rounded-sm text-sm font-medium hover:underline">
          <span aria-hidden="true">‹ </span>Coleções
        </Link>
        {colecaoId ? <Conteudo id={colecaoId} /> : <Inexistente />}
      </main>
    </>
  );
}

function idDaRota(valor: string): ColecaoId | null {
  try {
    return ColecaoId.de(valor);
  } catch {
    return null;
  }
}

type Dialogo =
  | { tipo: 'adicionar' }
  | { tipo: 'renomear' }
  | { tipo: 'excluir' }
  | { tipo: 'remover'; passagem: Passagem; nome: string };

function Conteudo({ id }: { id: ColecaoId }) {
  const { canon } = useDependencias();
  const navigate = useNavigate();
  const consulta = useColecao(id);
  const editar = useEditarColecoes();
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null);

  const aberta = consulta.data;
  useEffect(() => {
    if (aberta) document.title = `${aberta.colecao.titulo} · Bíblia App`;
  }, [aberta]);

  if (consulta.isError) return <Inexistente />;
  if (!aberta) return <p className="mt-6 text-sm text-stone-600">Carregando…</p>;
  const { colecao, itens } = aberta;

  const fechar = () => {
    setDialogo(null);
    setErro(null);
    setTimeout(() => titulo.current?.focus(), 0);
  };
  const falhou = (e: unknown) =>
    setErro(`Não foi possível salvar. ${e instanceof Error ? e.message : ''}`.trim());
  const nomeDe = (p: Passagem) => p.formatar(canon.livro(p.inicio.livro));

  return (
    <>
      <div className="mt-3 flex items-start gap-2 border-b border-stone-300 pb-3">
        <div className="min-w-0 flex-1">
          <h1
            ref={titulo}
            tabIndex={-1}
            className="font-serif text-2xl font-semibold break-words focus:outline-none"
          >
            {colecao.titulo}
          </h1>
          <p className="text-sm text-stone-600">{textos(itens.length)}</p>
        </div>
        <button
          type="button"
          onClick={() => setDialogo({ tipo: 'adicionar' })}
          className="bg-primaria text-sobre-tinta focus-visible:outline-primaria mt-1 shrink-0 rounded-md px-3 py-1.5 text-sm font-medium hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          + Adicionar texto
        </button>
        <div className="mt-0.5">
          <MenuAcoes
            rotulo={`Ações da coleção ${colecao.titulo}`}
            acoes={[
              { rotulo: 'Renomear', onSelecionar: () => setDialogo({ tipo: 'renomear' }) },
              {
                rotulo: 'Excluir coleção',
                perigosa: true,
                onSelecionar: () => setDialogo({ tipo: 'excluir' }),
              },
            ]}
          />
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {aviso}
      </p>

      {itens.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-stone-300 bg-white/60 px-5 py-6 text-center text-sm text-stone-600">
          <p>
            Esta coleção ainda não tem textos. Use Adicionar texto ou, na leitura, toque num
            versículo (ou selecione um trecho) e escolha Adicionar à coleção.
          </p>
        </div>
      ) : (
        <ol aria-label={`Textos de ${colecao.titulo}`} className="divide-y divide-stone-200">
          {itens.map((item) => (
            <ItemDaColecao
              key={item.passagem.chave()}
              item={item}
              colecao={id}
              nome={nomeDe(item.passagem)}
              onRemover={() =>
                setDialogo({
                  tipo: 'remover',
                  passagem: item.passagem,
                  nome: nomeDe(item.passagem),
                })
              }
            />
          ))}
        </ol>
      )}

      {dialogo?.tipo === 'adicionar' && (
        <DialogoAdicionarPassagem colecao={colecao} onAviso={setAviso} onFechar={fechar} />
      )}
      {dialogo?.tipo === 'renomear' && (
        <DialogoTituloColecao
          titulo="Renomear coleção"
          inicial={colecao.titulo}
          confirmar="Salvar"
          ocupado={editar.isPending}
          erro={erro}
          onSalvar={(t) =>
            editar.mutate(
              { tipo: 'renomear', id, titulo: t },
              {
                onSuccess: (c) => {
                  fechar();
                  setAviso(`Coleção renomeada: ${c?.titulo ?? t}.`);
                },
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
          mensagem={`A coleção ${colecao.titulo} será apagada. Os textos, favoritos, destaques e anotações continuam na Bíblia.`}
          confirmar="Excluir coleção"
          ocupado={editar.isPending}
          erro={erro}
          onConfirmar={() =>
            editar.mutate(
              { tipo: 'excluir', id },
              { onSuccess: () => void navigate(VOLTAR, { replace: true }), onError: falhou },
            )
          }
          onFechar={fechar}
        />
      )}
      {dialogo?.tipo === 'remover' && (
        <DialogoConfirmacao
          titulo="Remover da coleção?"
          mensagem={`${dialogo.nome} sai de ${colecao.titulo}. O texto e suas marcações continuam na Bíblia.`}
          confirmar="Remover"
          ocupado={editar.isPending}
          erro={erro}
          onConfirmar={() =>
            editar.mutate(
              { tipo: 'remover', id, passagem: dialogo.passagem },
              {
                onSuccess: () => {
                  fechar();
                  setAviso(`Removido: ${dialogo.nome}.`);
                },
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

/** RF10.4 — referência e só a primeira linha do primeiro versículo ("…" se há mais). */
function ItemDaColecao({
  item,
  colecao,
  nome,
  onRemover,
}: {
  item: ItemColecao;
  colecao: ColecaoId;
  nome: string;
  onRemover: () => void;
}) {
  const { passagem, texto } = item;
  return (
    <li className="flex items-start gap-1 py-1">
      <Link
        to={caminhoNaColecao(colecao, passagem)}
        className="focus-visible:outline-primaria -mx-2 min-w-0 flex-1 rounded-md px-2 py-2.5 hover:bg-stone-50 focus-visible:outline-2"
      >
        <span className="text-sm font-semibold">{nome}</span>
        <span className="mt-1 block truncate font-serif text-[1.05rem] text-stone-800">
          {texto ? `${texto}${passagem.variosVersiculos ? ' …' : ''}` : '…'}
        </span>
      </Link>
      <div className="pt-1.5">
        <MenuAcoes
          rotulo={`Ações de ${nome}`}
          acoes={[{ rotulo: 'Remover da coleção', perigosa: true, onSelecionar: onRemover }]}
        />
      </div>
    </li>
  );
}

function Inexistente() {
  return (
    <div className="mt-8 rounded-lg border border-dashed border-stone-300 bg-white/60 px-5 py-6 text-center text-sm text-stone-600">
      <h1 className="font-semibold text-stone-800">Coleção não encontrada</h1>
      <p className="mt-2">Ela pode ter sido excluída.</p>
    </div>
  );
}
