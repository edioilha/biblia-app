import { useState } from 'react';
import type { Referencia } from '../../../dominio/biblia';
import type { DestaqueId } from '../../../dominio/estudo';
import { idBotaoVersiculo } from '../../componentes/idsVersiculo';
import type { MarcacoesDoCapitulo } from '../../hooks/useMarcacoes';

type BarraAberta =
  | { tipo: 'versiculo'; capitulo: string; versiculo: number }
  | { tipo: 'destaque'; capitulo: string; id: DestaqueId };

/**
 * Barra aberta pelo número do versículo ou por um destaque tocado. Vale só para o
 * capítulo em que foi aberta (trocar de capítulo fecha a barra).
 */
export function useBarraLeitura(capitulo: Referencia | null, marcacoes: MarcacoesDoCapitulo) {
  const [barra, setBarra] = useState<BarraAberta | null>(null);
  const atual = capitulo && barra?.capitulo === capitulo.chave() ? barra : null;
  const selecionado = atual?.tipo === 'versiculo' ? atual.versiculo : null;
  const destaqueAtivo = atual?.tipo === 'destaque' ? (marcacoes?.destaque(atual.id) ?? null) : null;

  return {
    selecionado,
    destaqueAtivo,
    abrirVersiculo: (versiculo: number) => {
      if (capitulo) setBarra({ tipo: 'versiculo', capitulo: capitulo.chave(), versiculo });
    },
    abrirDestaque: (id: DestaqueId) => {
      if (capitulo) setBarra({ tipo: 'destaque', capitulo: capitulo.chave(), id });
    },
    fechar: () => setBarra(null),
    /** Fecha e devolve o foco ao número do versículo que abriu a barra. */
    fecharAcoes: () => {
      setBarra(null);
      if (selecionado !== null) document.getElementById(idBotaoVersiculo(selecionado))?.focus();
    },
  };
}

export type BarraLeitura = ReturnType<typeof useBarraLeitura>;
