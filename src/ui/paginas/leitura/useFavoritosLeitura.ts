import type { CapituloAberto } from '../../../aplicacao/casos-de-uso';
import { useAlternarFavorito } from '../../hooks/useFavoritos';
import type { MarcacoesDoCapitulo } from '../../hooks/useMarcacoes';
import type { Avisos } from './useAvisoLeitura';

/** US03 — favoritar o versículo, com atualização otimista. */
export function useFavoritosLeitura({
  exibido,
  marcacoes,
  nomeVersiculo,
  avisos,
  aoAlternar,
}: {
  exibido: CapituloAberto | null;
  marcacoes: MarcacoesDoCapitulo;
  nomeVersiculo: (versiculo: number) => string;
  avisos: Avisos;
  /** Chamado quando a troca começa (ex.: fechar a barra do versículo). */
  aoAlternar: () => void;
}) {
  const alternar = useAlternarFavorito();
  const capitulo = exibido?.capitulo.referencia ?? null;

  const favoritado = (versiculo: number) => {
    const base = marcacoes?.favoritado(versiculo) ?? false;
    const pendente = alternar.isPending ? alternar.variables : null;
    // Atualização otimista: inverte enquanto a gravação está em andamento.
    const emAndamento =
      pendente?.versiculo === versiculo &&
      capitulo !== null &&
      pendente.doCapitulo().equals(capitulo);
    return emAndamento ? !base : base;
  };

  const alternarFavorito = (versiculo: number) => {
    const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
    if (!alvo || alternar.isPending) return;
    const nome = nomeVersiculo(versiculo);
    aoAlternar();
    alternar.mutate(alvo, {
      onSuccess: (agora) =>
        avisos.avisar(
          agora ? `${nome} adicionado aos favoritos.` : `${nome} removido dos favoritos.`,
        ),
      onError: () => avisos.avisarErro(`Não foi possível atualizar o favorito de ${nome}.`),
    });
  };

  return { favoritado, alternar: alternarFavorito };
}
