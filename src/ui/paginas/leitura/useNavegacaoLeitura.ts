import { useLocation, useNavigate, useSearchParams } from 'react-router';
import type { CapituloAberto } from '../../../aplicacao/casos-de-uso';
import type { Referencia } from '../../../dominio/biblia';
import {
  CONSULTA_LIVRO_COM_PAINEL,
  CONSULTA_PAINEL_LATERAL,
} from '../../componentes/PainelCapitulo';
import { idBotaoVersiculo } from '../../componentes/idsVersiculo';
import { useDependencias } from '../../contexto/Dependencias';
import { useConfiguracaoLeitura } from '../../hooks/useConfiguracaoLeitura';
import { useConsultaMidia } from '../../hooks/useConsultaMidia';
import { useLivroAberto } from '../../hooks/useLivroAberto';
import { useNavegacaoCapitulos } from '../../hooks/useNavegacaoCapitulos';
import { caminhoLeitura, contextoColecaoDaUrl } from '../../rotas';
import type { PainelEstudos } from './usePainelEstudos';

/**
 * Para onde a leitura vai: capítulos, páginas do livro aberto e versículos, mantendo o
 * contexto da coleção na URL.
 */
export function useNavegacaoLeitura(
  ref: Referencia,
  exibido: CapituloAberto | null,
  painel: PainelEstudos,
) {
  const { canon } = useDependencias();
  const navigate = useNavigate();

  // RF10.7 — aberta pela coleção: a faixa e o contexto (na URL) seguem pelas setas dos
  // capítulos e pelos versículos; escolher outra referência no seletor sai da coleção.
  const [params] = useSearchParams();
  const { search } = useLocation();
  const contextoColecao = contextoColecaoDaUrl(params, canon);
  const naColecao = contextoColecao ? search : '';
  const ultimoEmFoco =
    contextoColecao?.passagem.inicio.equals(ref) === true ? contextoColecao.passagem.ultimo : null;

  // Navegação parte do capítulo exibido (não do pedido), para não "pular" durante o carregamento.
  const irPara = (destino: Referencia | null | undefined) =>
    destino ? () => void navigate(caminhoLeitura(destino) + naColecao) : null;
  const irAnterior = irPara(exibido?.anterior);
  const irProximo = irPara(exibido?.proximo);

  // BL-04 — livro aberto (opção "Duas" no Aa): só em telas largas e, com o painel aberto,
  // só se ainda couberem as duas páginas; senão, uma página que rola.
  const lateral = useConsultaMidia(CONSULTA_PAINEL_LATERAL);
  const leitura = useConfiguracaoLeitura();
  const cabeComPainel = useConsultaMidia(CONSULTA_LIVRO_COM_PAINEL);
  const duasPaginas = leitura?.paginas === 'DUAS' && lateral && (!painel.aberto || cabeComPainel);
  const [refColunas, livroAberto] = useLivroAberto(
    duasPaginas,
    exibido?.capitulo.referencia.chave() ?? null,
  );

  // Folheando, as setas, ← → e o gesto viram a página; no fim (ou no começo), o capítulo.
  const voltarPagina = duasPaginas && livroAberto.par > 0 ? livroAberto.voltar : null;
  const avancarPagina =
    duasPaginas && livroAberto.par < livroAberto.pares - 1 ? livroAberto.avancar : null;
  const anterior =
    voltarPagina ??
    (irAnterior && duasPaginas
      ? () => {
          livroAberto.abrirNoFim();
          irAnterior();
        }
      : irAnterior);
  const proximo = avancarPagina ?? irProximo;
  const toque = useNavegacaoCapitulos(anterior, proximo);

  /** Do painel de estudos para o versículo: na gaveta (tela estreita), fecha o painel. */
  const irParaVersiculo = (versiculo: number) => {
    const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
    if (!alvo) return;
    if (!lateral) painel.fechar(false);
    void navigate(caminhoLeitura(alvo) + naColecao, { replace: true });
    const el = document.getElementById(`v${versiculo}`);
    if (el && duasPaginas) livroAberto.revelar(el);
    else el?.scrollIntoView?.({ block: 'center' });
    document.getElementById(idBotaoVersiculo(versiculo))?.focus({ preventScroll: true });
  };

  // A ref das colunas vai à parte (como em useLivroAberto): misturada aos valores de
  // renderização, o React Compiler trataria o objeto inteiro como ref.
  const navegacao = {
    contextoColecao,
    ultimoEmFoco,
    lateral,
    duasPaginas,
    livroAberto,
    anterior,
    proximo,
    voltarPagina,
    avancarPagina,
    toque,
    irParaVersiculo,
  };
  return [refColunas, navegacao] as const;
}
