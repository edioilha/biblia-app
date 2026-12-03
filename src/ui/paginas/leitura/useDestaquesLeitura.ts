import { useState } from 'react';
import type { CapituloAberto } from '../../../aplicacao/casos-de-uso';
import {
  TextoDoCapitulo,
  type CorDestaque,
  type Destaque,
  type IntervaloTexto,
} from '../../../dominio/estudo';
import { avisoDestaqueVisto, registrarAvisoDestaqueVisto } from '../../avisoDestaque';
import { NOME_COR } from '../../componentes/nomesCores';
import { useEditarDestaques, type AcaoDestaque } from '../../hooks/useDestaques';
import type { MarcacoesDoCapitulo } from '../../hooks/useMarcacoes';
import type { Avisos } from './useAvisoLeitura';
import type { BarraLeitura } from './useBarraLeitura';

/** UC05 — marca-texto: marcar e desmarcar a seleção, mudar a cor e remover destaques. */
export function useDestaquesLeitura({
  exibido,
  marcacoes,
  selecao,
  limparSelecao,
  barra,
  nomeVersiculo,
  avisos,
}: {
  exibido: CapituloAberto | null;
  marcacoes: MarcacoesDoCapitulo;
  selecao: IntervaloTexto | null;
  limparSelecao: () => void;
  barra: Pick<BarraLeitura, 'fechar' | 'fecharAcoes'>;
  nomeVersiculo: (versiculo: number) => string;
  avisos: Avisos;
}) {
  const editar = useEditarDestaques();

  const editarDestaques = (acao: AcaoDestaque, sucesso: string, falha: string) => {
    if (editar.isPending) return;
    editar.mutate(acao, {
      onSuccess: () => avisos.avisar(sucesso),
      onError: () => avisos.avisarErro(falha),
    });
  };

  // Aviso, na primeira marcação, de que o destaque vale só para esta versão.
  const [mostrarAviso, setMostrarAviso] = useState(() => !avisoDestaqueVisto());
  const dispensarAviso = () => {
    registrarAvisoDestaqueVisto();
    setMostrarAviso(false);
  };

  const marcar = (cor: CorDestaque) => {
    if (!selecao || !exibido) return;
    if (mostrarAviso) dispensarAviso();
    limparSelecao();
    editarDestaques(
      { tipo: 'marcar', versao: exibido.capitulo.versaoId, trecho: selecao, cor },
      `Trecho marcado em ${NOME_COR[cor]}.`,
      'Não foi possível marcar o trecho.',
    );
  };

  const desmarcarSelecao = () => {
    if (!selecao || !exibido) return;
    limparSelecao();
    editarDestaques(
      { tipo: 'desmarcar', versao: exibido.capitulo.versaoId, trecho: selecao },
      'Marcação removida do trecho.',
      'Não foi possível remover a marcação.',
    );
  };

  const temMarcacao = (versiculo: number) => {
    const v = exibido?.capitulo.versiculo(versiculo);
    return !!v && (marcacoes?.faixasDestacadas(versiculo, v.texto.length).length ?? 0) > 0;
  };

  const removerDoVersiculo = (versiculo: number) => {
    if (!exibido) return;
    const trecho = new TextoDoCapitulo(exibido.capitulo).intervaloDoVersiculo(versiculo);
    const nome = nomeVersiculo(versiculo);
    barra.fecharAcoes();
    if (!trecho) return;
    editarDestaques(
      { tipo: 'desmarcar', versao: exibido.capitulo.versaoId, trecho },
      `Marcação removida de ${nome}.`,
      `Não foi possível remover a marcação de ${nome}.`,
    );
  };

  const mudarCor = (destaque: Destaque, cor: CorDestaque) => {
    barra.fechar();
    editarDestaques(
      { tipo: 'cor', destaque, cor },
      `Destaque alterado para ${NOME_COR[cor]}.`,
      'Não foi possível alterar a cor do destaque.',
    );
  };

  const remover = (destaque: Destaque) => {
    barra.fechar();
    editarDestaques(
      { tipo: 'remover', destaque },
      'Destaque removido.',
      'Não foi possível remover o destaque.',
    );
  };

  return {
    ocupado: editar.isPending,
    avisoVersao:
      mostrarAviso && exibido
        ? { sigla: exibido.capitulo.versaoId, onDispensar: dispensarAviso }
        : undefined,
    selecaoSobrepoeDestaque:
      selecao !== null && !!marcacoes?.destaques.some((d) => d.intervalo.sobrepoe(selecao)),
    marcar,
    desmarcarSelecao,
    temMarcacao,
    removerDoVersiculo,
    mudarCor,
    remover,
  };
}
