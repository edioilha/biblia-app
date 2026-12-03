import { useEffect, useRef, useState } from 'react';
import type { AlvoAnotacao, CapituloAberto } from '../../../aplicacao/casos-de-uso';
import type { Anotacao, Destaque, ModoExibicao } from '../../../dominio/estudo';
import { idBotaoVersiculo } from '../../componentes/idsVersiculo';
import { useDependencias } from '../../contexto/Dependencias';
import { useEditarAnotacoes } from '../../hooks/useAnotacoes';
import { rotuloDestaque } from './rotulos';
import type { Avisos } from './useAvisoLeitura';
import type { BarraLeitura } from './useBarraLeitura';

interface EditorAberto {
  titulo: string;
  /** Nova nota: versículo ou destaque. */
  alvo?: AlvoAnotacao;
  /** Edição. */
  anotacao?: Anotacao;
  /** Elemento que recebe o foco ao fechar. */
  foco: HTMLElement | null;
}

/** UC06 — editor de anotação (nova no versículo/destaque, ou edição). */
export function useNotaLeitura({
  exibido,
  barra,
  nomeVersiculo,
  avisos,
}: {
  exibido: CapituloAberto | null;
  barra: Pick<BarraLeitura, 'fechar'>;
  nomeVersiculo: (versiculo: number) => string;
  avisos: Avisos;
}) {
  const { canon } = useDependencias();
  const editarNotas = useEditarAnotacoes();
  const [editor, setEditor] = useState<EditorAberto | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  // Foca só depois que o <dialog> desmonta: com o modal aberto, o resto da página é inerte.
  const focoAoFechar = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (editor) return;
    focoAoFechar.current?.();
    focoAoFechar.current = null;
  }, [editor]);

  const abrir = (aberto: Omit<EditorAberto, 'foco'>) => {
    // Foco a devolver ao fechar: o botão do versículo ou o "Editar nota" acionado.
    const versiculo = aberto.anotacao?.referencia.versiculo ?? aberto.alvo?.versiculo.versiculo;
    const ativo = document.activeElement;
    const foco =
      aberto.anotacao && ativo instanceof HTMLElement && ativo !== document.body
        ? ativo
        : versiculo
          ? document.getElementById(idBotaoVersiculo(versiculo))
          : null;
    barra.fechar();
    setErro(null);
    setEditor({ ...aberto, foco });
  };

  /** `noVersiculo`: o elemento de origem vai sumir (nota excluída), foca o versículo. */
  const fechar = (noVersiculo = false) => {
    const anterior = editor;
    const versiculo =
      anterior?.anotacao?.referencia.versiculo ?? anterior?.alvo?.versiculo.versiculo;
    focoAoFechar.current = () => {
      const alvo =
        !noVersiculo && anterior?.foco?.isConnected
          ? anterior.foco
          : versiculo
            ? document.getElementById(idBotaoVersiculo(versiculo))
            : null;
      alvo?.focus();
    };
    setEditor(null);
  };

  const anotarVersiculo = (versiculo: number) => {
    const ref = exibido?.capitulo.versiculo(versiculo)?.referencia;
    if (!ref) return;
    abrir({
      titulo: `Nota em ${nomeVersiculo(versiculo)}`,
      alvo: { versiculo: ref, destaque: null },
    });
  };

  const anotarDestaque = (destaque: Destaque) => {
    if (!exibido) return;
    abrir({
      titulo: `Nota no destaque ${rotuloDestaque(destaque, exibido.livro.nome)}`,
      alvo: { versiculo: destaque.intervalo.inicio.versiculo, destaque: destaque.id },
    });
  };

  const editarNota = (anotacao: Anotacao) =>
    abrir({
      titulo: `Nota em ${anotacao.referencia.formatar(canon.livro(anotacao.referencia.livro))}`,
      anotacao,
    });

  const salvar = (conteudo: string, exibicao: ModoExibicao) => {
    if (!editor || editarNotas.isPending) return;
    const ref = editor.anotacao?.referencia ?? editor.alvo?.versiculo;
    const nome = ref ? ref.formatar(canon.livro(ref.livro)) : '';
    const acao = editor.anotacao
      ? ({ tipo: 'editar', anotacao: editor.anotacao, conteudo, exibicao } as const)
      : editor.alvo
        ? ({ tipo: 'criar', alvo: editor.alvo, conteudo, exibicao } as const)
        : null;
    if (!acao) return;
    editarNotas.mutate(acao, {
      onSuccess: () => {
        fechar();
        avisos.avisar(editor.anotacao ? `Nota de ${nome} atualizada.` : `Nota salva em ${nome}.`);
      },
      onError: (e) =>
        setErro(`Não foi possível salvar a nota. ${e instanceof Error ? e.message : ''}`),
    });
  };

  const excluir = () => {
    const anotacao = editor?.anotacao;
    if (!anotacao || editarNotas.isPending) return;
    editarNotas.mutate(
      { tipo: 'excluir', anotacao },
      {
        onSuccess: () => {
          fechar(true);
          avisos.avisar('Nota excluída.');
        },
        onError: () => setErro('Não foi possível excluir a nota.'),
      },
    );
  };

  return {
    editor,
    erro,
    ocupado: editarNotas.isPending,
    anotarVersiculo,
    anotarDestaque,
    editarNota,
    salvar,
    excluir,
    fechar: () => fechar(),
  };
}
