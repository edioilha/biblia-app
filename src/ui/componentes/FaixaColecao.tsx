import { Link, useLocation } from 'react-router';
import type { Passagem } from '../../dominio/estudo';
import { useDependencias } from '../contexto/Dependencias';
import { useColecao } from '../hooks/useColecoes';
import { caminhoColecao, caminhoNaColecao, type ContextoColecao } from '../rotas';

const botao =
  'focus-visible:outline-primaria flex shrink-0 items-center gap-1 rounded-md border border-stone-300 bg-white px-2.5 py-1 hover:bg-stone-100 focus-visible:outline-2';

/**
 * RF10.7 / UC14 A6 — faixa da leitura aberta pela coleção: título (volta à lista), posição
 * ("2 de 5"), Anterior e Próximo pela ordem da coleção, e ✕ para seguir lendo sem ela.
 * Fica no cabeçalho fixo, sempre à vista. Some se a coleção ou a passagem não existem mais.
 */
export function FaixaColecao({ contexto }: { contexto: ContextoColecao }) {
  const { canon } = useDependencias();
  const { pathname } = useLocation();
  const colecao = useColecao(contexto.id).data?.colecao;
  const posicao = colecao?.posicaoDe(contexto.passagem);
  if (!colecao || !posicao) return null;

  const nome = (p: Passagem) => p.formatar(canon.livro(p.inicio.livro));
  const ir = (p: Passagem | null, rotulo: string, simbolo: string, depois: boolean) =>
    p ? (
      <Link
        to={caminhoNaColecao(colecao.id, p)}
        aria-label={`${rotulo}: ${nome(p)}`}
        title={nome(p)}
        className={botao}
      >
        {!depois && <span aria-hidden="true">{simbolo}</span>}
        <span className="max-sm:sr-only">{rotulo}</span>
        {depois && <span aria-hidden="true">{simbolo}</span>}
      </Link>
    ) : (
      // Na ponta da lista: botão desabilitado (fica no lugar, sem levar a lugar nenhum).
      <button type="button" disabled className={`${botao} disabled:opacity-40`}>
        {!depois && <span aria-hidden="true">{simbolo}</span>}
        <span className="max-sm:sr-only">{rotulo}</span>
        {depois && <span aria-hidden="true">{simbolo}</span>}
      </button>
    );

  return (
    <nav aria-label="Coleção" className="border-t border-stone-200 bg-stone-50">
      <div className="mx-auto flex max-w-5xl items-center gap-2 px-4 py-2 font-sans text-sm">
        {ir(posicao.anterior, 'Anterior', '‹', false)}
        <p className="min-w-0 flex-1 text-center">
          <Link
            to={caminhoColecao(colecao.id)}
            className="block truncate font-semibold hover:underline"
          >
            {colecao.titulo}
          </Link>
          <span className="text-stone-600">
            {nome(contexto.passagem)} · {posicao.indice + 1} de {colecao.passagens.length}
          </span>
        </p>
        {ir(posicao.proxima, 'Próximo', '›', true)}
        <Link
          to={pathname}
          aria-label="Sair da coleção"
          title="Sair da coleção"
          className="focus-visible:outline-primaria flex size-8 shrink-0 items-center justify-center rounded-full text-base hover:bg-stone-200 focus-visible:outline-2"
        >
          <span aria-hidden="true">✕</span>
        </Link>
      </div>
    </nav>
  );
}
