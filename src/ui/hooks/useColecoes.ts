import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Referencia, Versao } from '../../dominio/biblia';
import type { Colecao, ColecaoId, Passagem } from '../../dominio/estudo';
import { chaves } from '../consultas/clienteConsultas';
import { useDependencias } from '../contexto/Dependencias';
import { useVersaoAtiva } from './useVersoes';

/** UC14 — todas as coleções, da editada por último para a mais antiga. */
export function useColecoes() {
  const { listarColecoes } = useDependencias();
  return useQuery({
    queryKey: chaves.listaColecoes(),
    queryFn: () => listarColecoes.executar(),
  });
}

/** UC14 — coleção aberta, com o primeiro versículo de cada passagem na versão ativa. */
export function useColecao(id: ColecaoId) {
  const { abrirColecao } = useDependencias();
  const versao = useVersaoAtiva();
  return useQuery({
    queryKey: chaves.colecao(id, versao?.id ?? null),
    queryFn: () => abrirColecao.executar((versao as Versao).id, id),
    enabled: versao !== undefined,
  });
}

/** UC14 A1 — texto do capítulo na versão ativa, para escolher os versículos. */
export function useTextoCapitulo(ref: Referencia) {
  const { lerCapitulo } = useDependencias();
  const versao = useVersaoAtiva();
  return useQuery({
    queryKey: chaves.textoCapitulo(versao?.id ?? null, ref),
    queryFn: () => lerCapitulo.executar((versao as Versao).id, ref),
    enabled: versao !== undefined,
  });
}

/** Ações sobre coleções (UC14). */
export type AcaoColecao =
  | { tipo: 'criar'; titulo: string; passagem?: Passagem | null }
  | { tipo: 'renomear'; id: ColecaoId; titulo: string }
  | { tipo: 'adicionar'; id: ColecaoId; passagem: Passagem }
  | { tipo: 'remover'; id: ColecaoId; passagem: Passagem }
  | { tipo: 'excluir'; id: ColecaoId };

/** UC14 — cria, altera ou exclui; ao terminar, recarrega as coleções. */
export function useEditarColecoes() {
  const { criarColecao, editarColecao } = useDependencias();
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: async (acao: AcaoColecao): Promise<Colecao | null> => {
      switch (acao.tipo) {
        case 'criar':
          return criarColecao.executar(acao.titulo, acao.passagem ?? null);
        case 'renomear':
          return editarColecao.renomear(acao.id, acao.titulo);
        case 'adicionar':
          return editarColecao.adicionar(acao.id, acao.passagem);
        case 'remover':
          return editarColecao.remover(acao.id, acao.passagem);
        case 'excluir':
          await editarColecao.excluir(acao.id);
          return null;
      }
    },
    onSettled: () => cliente.invalidateQueries({ queryKey: chaves.colecoes() }),
  });
}
