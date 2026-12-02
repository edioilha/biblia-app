import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import type { Referencia } from '../../dominio/biblia';
import type { AlvoAnotacao } from '../../aplicacao/casos-de-uso';
import {
  Passagem,
  TextoDoCapitulo,
  type Anotacao,
  type CorDestaque,
  type Destaque,
  type DestaqueId,
  type IntervaloTexto,
  type ModoExibicao,
} from '../../dominio/estudo';
import { AcoesVersiculo } from '../componentes/AcoesVersiculo';
import { BarraDestaque, BarraSelecao } from '../componentes/BarrasMarcaTexto';
import { BarraSuperior } from '../componentes/BarraSuperior';
import { DialogoColecoes } from '../componentes/DialogoColecoes';
import { FaixaColecao } from '../componentes/FaixaColecao';
import { EditorAnotacao } from '../componentes/EditorAnotacao';
import { FaixaPlano } from '../componentes/FaixaPlano';
import { idBotaoVersiculo } from '../componentes/idsVersiculo';
import { NOME_COR } from '../componentes/nomesCores';
import { PaginaPapel } from '../componentes/PaginaPapel';
import {
  CONSULTA_LIVRO_COM_PAINEL,
  CONSULTA_PAINEL_LATERAL,
  ID_PAINEL_CAPITULO,
  PainelCapitulo,
} from '../componentes/PainelCapitulo';
import { PainelLeitura } from '../componentes/PainelLeitura';
import { SeletorReferencia } from '../componentes/SeletorReferencia';
import { useDependencias } from '../contexto/Dependencias';
import { useCapitulo } from '../hooks/useCapitulo';
import { useConfiguracaoLeitura } from '../hooks/useConfiguracaoLeitura';
import { useConsultaMidia } from '../hooks/useConsultaMidia';
import { useLivroAberto } from '../hooks/useLivroAberto';
import { useEditarAnotacoes } from '../hooks/useAnotacoes';
import { useEditarDestaques, type AcaoDestaque } from '../hooks/useDestaques';
import { useAlternarFavorito } from '../hooks/useFavoritos';
import { useMarcacoes } from '../hooks/useMarcacoes';
import { useNavegacaoCapitulos } from '../hooks/useNavegacaoCapitulos';
import { useLeiturasDoCapitulo } from '../hooks/usePlanos';
import { useSelecaoTexto } from '../hooks/useSelecaoTexto';
import { useVersaoAtiva } from '../hooks/useVersoes';
import { avisoDestaqueVisto, registrarAvisoDestaqueVisto } from '../avisoDestaque';
import { caminhoLeitura, contextoColecaoDaUrl, referenciaDaRota } from '../rotas';

/** UC01 — Ler capítulo (rota /ler/:livro/:capitulo/:versiculo?). */
export function LeituraPage() {
  const { canon } = useDependencias();
  const versao = useVersaoAtiva();
  const { livro, capitulo, versiculo } = useParams();
  const ref = useMemo(
    () => referenciaDaRota({ livro, capitulo, versiculo }, canon),
    [livro, capitulo, versiculo, canon],
  );
  if (!ref) return <ReferenciaInexistente />;
  return <Leitura referencia={ref} nomeVersao={versao?.nome ?? ''} sigla={versao?.sigla ?? ''} />;
}

function Leitura({
  referencia: ref,
  nomeVersao,
  sigla,
}: {
  referencia: Referencia;
  nomeVersao: string;
  sigla: string;
}) {
  const { canon } = useDependencias();
  const navigate = useNavigate();
  const { aberto, erro, carregando } = useCapitulo(ref);

  // RF10.7 — aberta pela coleção: a faixa e o contexto (na URL) seguem pelas setas dos
  // capítulos e pelos versículos; escolher outra referência no seletor sai da coleção.
  const [params] = useSearchParams();
  const { search } = useLocation();
  const contextoColecao = contextoColecaoDaUrl(params, canon);
  const naColecao = contextoColecao ? search : '';
  const ultimoEmFoco =
    contextoColecao?.passagem.inicio.equals(ref) === true ? contextoColecao.passagem.ultimo : null;

  // Navegação parte do capítulo exibido (não do pedido), para não "pular" durante o carregamento.
  const exibido = aberto;
  const irPara = (destino: Referencia | null | undefined) =>
    destino ? () => void navigate(caminhoLeitura(destino) + naColecao) : null;
  const irAnterior = irPara(exibido?.anterior);
  const irProximo = irPara(exibido?.proximo);

  // BL-04 — painel "Estudos do capítulo": ao lado da página em telas largas, gaveta nas
  // menores. Continua aberto ao trocar de capítulo.
  const [painelAberto, setPainelAberto] = useState(false);
  const lateral = useConsultaMidia(CONSULTA_PAINEL_LATERAL);
  const painelAoLado = painelAberto && lateral;

  // BL-04 — livro aberto (opção "Duas" no Aa): só em telas largas e, com o painel aberto,
  // só se ainda couberem as duas páginas; senão, uma página que rola.
  const leitura = useConfiguracaoLeitura();
  const cabeComPainel = useConsultaMidia(CONSULTA_LIVRO_COM_PAINEL);
  const duasPaginas = leitura?.paginas === 'DUAS' && lateral && (!painelAberto || cabeComPainel);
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

  const titulo = ref.doCapitulo().formatar(canon.livro(ref.livro));
  useEffect(() => {
    document.title = `${titulo} · Bíblia App`;
  }, [titulo]);

  // Marcações do capítulo exibido (UC04, UC05).
  const capituloExibido = exibido?.capitulo.referencia ?? null;
  const marcacoes = useMarcacoes(exibido?.capitulo ?? null);
  const leiturasDoPlano = useLeiturasDoCapitulo(capituloExibido);
  const alternar = useAlternarFavorito();
  const editar = useEditarDestaques();
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean } | null>(null);

  // Barra aberta pelo número do versículo ou por um destaque tocado. Vale só para o
  // capítulo em que foi aberta (trocar de capítulo fecha a barra).
  const [barra, setBarra] = useState<BarraAberta | null>(null);
  const barraAtual = capituloExibido && barra?.capitulo === capituloExibido.chave() ? barra : null;
  const selecionado = barraAtual?.tipo === 'versiculo' ? barraAtual.versiculo : null;
  const destaqueAtivo =
    barraAtual?.tipo === 'destaque' ? (marcacoes?.destaque(barraAtual.id) ?? null) : null;

  // UC05 — seleção de texto; selecionar fecha as outras barras.
  const refTexto = useRef<HTMLDivElement>(null);
  const refBarraSelecao = useRef<HTMLDivElement>(null);
  const { selecao, limpar: limparSelecao } = useSelecaoTexto(
    refTexto,
    refBarraSelecao,
    exibido?.capitulo ?? null,
    () => setBarra(null),
  );

  const favoritado = (versiculo: number) => {
    const base = marcacoes?.favoritado(versiculo) ?? false;
    const pendente = alternar.isPending ? alternar.variables : null;
    // Atualização otimista: inverte enquanto a gravação está em andamento.
    const emAndamento =
      pendente?.versiculo === versiculo &&
      capituloExibido !== null &&
      pendente.doCapitulo().equals(capituloExibido);
    return emAndamento ? !base : base;
  };

  const temMarcacao = (versiculo: number) => {
    const v = exibido?.capitulo.versiculo(versiculo);
    return !!v && (marcacoes?.faixasDestacadas(versiculo, v.texto.length).length ?? 0) > 0;
  };

  const abrirOuFecharAcoes = (versiculo: number) => {
    if (versiculo === selecionado) fecharAcoes();
    else if (capituloExibido) {
      limparSelecao();
      setBarra({ tipo: 'versiculo', capitulo: capituloExibido.chave(), versiculo });
    }
  };

  const fecharAcoes = () => {
    const versiculo = selecionado;
    setBarra(null);
    if (versiculo !== null) {
      document.getElementById(idBotaoVersiculo(versiculo))?.focus();
    }
  };

  const abrirDestaque = (id: DestaqueId) => {
    if (capituloExibido) setBarra({ tipo: 'destaque', capitulo: capituloExibido.chave(), id });
  };

  const nomeVersiculo = (versiculo: number) => {
    const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
    return alvo ? alvo.formatar(canon.livro(alvo.livro)) : '';
  };

  const alternarFavorito = (versiculo: number) => {
    const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
    if (!alvo || alternar.isPending) return;
    const nome = nomeVersiculo(versiculo);
    fecharAcoes();
    alternar.mutate(alvo, {
      onSuccess: (agora) =>
        setAviso({
          texto: agora ? `${nome} adicionado aos favoritos.` : `${nome} removido dos favoritos.`,
          erro: false,
        }),
      onError: () =>
        setAviso({ texto: `Não foi possível atualizar o favorito de ${nome}.`, erro: true }),
    });
  };

  const editarDestaques = (acao: AcaoDestaque, sucesso: string, falha: string) => {
    if (editar.isPending) return;
    editar.mutate(acao, {
      onSuccess: () => setAviso({ texto: sucesso, erro: false }),
      onError: () => setAviso({ texto: falha, erro: true }),
    });
  };

  const [mostrarAvisoDestaque, setMostrarAvisoDestaque] = useState(() => !avisoDestaqueVisto());
  const dispensarAvisoDestaque = () => {
    registrarAvisoDestaqueVisto();
    setMostrarAvisoDestaque(false);
  };

  const marcar = (cor: CorDestaque) => {
    if (!selecao || !exibido) return;
    if (mostrarAvisoDestaque) dispensarAvisoDestaque();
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

  const removerMarcacaoDoVersiculo = (versiculo: number) => {
    if (!exibido) return;
    const trecho = new TextoDoCapitulo(exibido.capitulo).intervaloDoVersiculo(versiculo);
    const nome = nomeVersiculo(versiculo);
    fecharAcoes();
    if (!trecho) return;
    editarDestaques(
      { tipo: 'desmarcar', versao: exibido.capitulo.versaoId, trecho },
      `Marcação removida de ${nome}.`,
      `Não foi possível remover a marcação de ${nome}.`,
    );
  };

  const mudarCor = (destaque: Destaque, cor: CorDestaque) => {
    setBarra(null);
    editarDestaques(
      { tipo: 'cor', destaque, cor },
      `Destaque alterado para ${NOME_COR[cor]}.`,
      'Não foi possível alterar a cor do destaque.',
    );
  };

  const removerDestaque = (destaque: Destaque) => {
    setBarra(null);
    editarDestaques(
      { tipo: 'remover', destaque },
      'Destaque removido.',
      'Não foi possível remover o destaque.',
    );
  };

  // UC06 — editor de anotação (nova no versículo/destaque, ou edição).
  const editarNotas = useEditarAnotacoes();
  const [editor, setEditor] = useState<EditorAberto | null>(null);
  const [erroEditor, setErroEditor] = useState<string | null>(null);

  const abrirEditor = (aberto: Omit<EditorAberto, 'foco'>) => {
    // Foco a devolver ao fechar: o botão do versículo ou o "Editar nota" acionado.
    const versiculo = aberto.anotacao?.referencia.versiculo ?? aberto.alvo?.versiculo.versiculo;
    const ativo = document.activeElement;
    const foco =
      aberto.anotacao && ativo instanceof HTMLElement && ativo !== document.body
        ? ativo
        : versiculo
          ? document.getElementById(idBotaoVersiculo(versiculo))
          : null;
    setBarra(null);
    setErroEditor(null);
    setEditor({ ...aberto, foco });
  };

  /** `noVersiculo`: o elemento de origem vai sumir (nota excluída), foca o versículo. */
  const fecharEditor = (noVersiculo = false) => {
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

  // Foca só depois que o <dialog> desmonta: com o modal aberto, o resto da página é inerte.
  const focoAoFechar = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (editor) return;
    focoAoFechar.current?.();
    focoAoFechar.current = null;
  }, [editor]);

  const anotarVersiculo = (versiculo: number) => {
    const ref = exibido?.capitulo.versiculo(versiculo)?.referencia;
    if (!ref) return;
    abrirEditor({
      titulo: `Nota em ${nomeVersiculo(versiculo)}`,
      alvo: { versiculo: ref, destaque: null },
    });
  };

  const anotarDestaque = (destaque: Destaque) => {
    if (!exibido) return;
    abrirEditor({
      titulo: `Nota no destaque ${rotuloDestaque(destaque, exibido.livro.nome)}`,
      alvo: { versiculo: destaque.intervalo.inicio.versiculo, destaque: destaque.id },
    });
  };

  const editarNota = (anotacao: Anotacao) =>
    abrirEditor({
      titulo: `Nota em ${anotacao.referencia.formatar(canon.livro(anotacao.referencia.livro))}`,
      anotacao,
    });

  const salvarNota = (conteudo: string, exibicao: ModoExibicao) => {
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
        fecharEditor();
        setAviso({
          texto: editor.anotacao ? `Nota de ${nome} atualizada.` : `Nota salva em ${nome}.`,
          erro: false,
        });
      },
      onError: (e) =>
        setErroEditor(`Não foi possível salvar a nota. ${e instanceof Error ? e.message : ''}`),
    });
  };

  const excluirNota = () => {
    const anotacao = editor?.anotacao;
    if (!anotacao || editarNotas.isPending) return;
    editarNotas.mutate(
      { tipo: 'excluir', anotacao },
      {
        onSuccess: () => {
          fecharEditor(true);
          setAviso({ texto: 'Nota excluída.', erro: false });
        },
        onError: () => setErroEditor('Não foi possível excluir a nota.'),
      },
    );
  };

  // UC14 A2 — adicionar o versículo, a seleção ou o destaque a uma coleção.
  const [paraColecao, setParaColecao] = useState<Passagem | null>(null);
  const abrirColecoes = (passagem: Passagem) => {
    setBarra(null);
    limparSelecao();
    setParaColecao(passagem);
  };
  const fecharColecoes = () => {
    const versiculo = paraColecao?.primeiro;
    setParaColecao(null);
    // Depois de o <dialog> desmontar (com ele aberto, a página é inerte).
    setTimeout(() => {
      if (versiculo) document.getElementById(idBotaoVersiculo(versiculo))?.focus();
    }, 0);
  };
  const passagemDoVersiculo = (versiculo: number) => {
    const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
    return alvo ? Passagem.criar(alvo) : null;
  };

  const botaoPainel = useRef<HTMLButtonElement>(null);
  const fecharPainel = (devolverFoco = true) => {
    setPainelAberto(false);
    if (devolverFoco) botaoPainel.current?.focus();
  };
  const irParaVersiculo = (versiculo: number) => {
    const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
    if (!alvo) return;
    if (!lateral) fecharPainel(false);
    void navigate(caminhoLeitura(alvo) + naColecao, { replace: true });
    const el = document.getElementById(`v${versiculo}`);
    if (el && duasPaginas) livroAberto.revelar(el);
    else el?.scrollIntoView?.({ block: 'center' });
    document.getElementById(idBotaoVersiculo(versiculo))?.focus({ preventScroll: true });
  };
  const algumaBarra = selecionado !== null || destaqueAtivo !== null || selecao !== null;
  const sobrepoeDestaque =
    selecao !== null && !!marcacoes?.destaques.some((d) => d.intervalo.sobrepoe(selecao));
  const folgaInferior =
    painelAberto && !lateral ? 'pb-[min(60dvh,32rem)]' : algumaBarra ? 'pb-28 sm:pb-28' : '';

  return (
    <>
      <BarraSuperior faixa={contextoColecao && <FaixaColecao contexto={contextoColecao} />}>
        <SeletorReferencia atual={ref} />
        <span
          className="border-papel-borda rounded-md border bg-white px-3 py-1.5 text-sm"
          title={nomeVersao}
        >
          {sigla}
        </span>
        <button
          ref={botaoPainel}
          type="button"
          aria-label="Estudos do capítulo"
          title="Estudos do capítulo"
          aria-expanded={painelAberto}
          aria-controls={painelAberto ? ID_PAINEL_CAPITULO : undefined}
          onClick={() => (painelAberto ? fecharPainel() : setPainelAberto(true))}
          className={`border-papel-borda hover:border-tinta-suave focus-visible:outline-primaria rounded-md border px-2 py-1.5 focus-visible:outline-2 ${painelAberto ? 'bg-stone-200' : 'bg-white'}`}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 5h16v14H4zM14 5v14M16.5 9h1.5M16.5 12h1.5M16.5 15h1.5" />
          </svg>
        </button>
        <PainelLeitura />
      </BarraSuperior>
      <FaixaPlano leituras={leiturasDoPlano} />

      <main
        className={`relative mx-auto px-2 py-6 sm:px-4 sm:py-10 ${painelAoLado ? 'grid max-w-7xl grid-cols-[minmax(0,1fr)_20rem] items-start gap-6' : 'max-w-5xl'} ${folgaInferior}`}
        onTouchStart={toque.onTouchStart}
        onTouchEnd={toque.onTouchEnd}
        aria-busy={carregando}
      >
        <div className={painelAoLado || duasPaginas ? 'px-14' : undefined}>
          {erro ? (
            <Mensagem titulo="Não foi possível abrir o capítulo">{erro.message}</Mensagem>
          ) : exibido ? (
            <PaginaPapel
              aberto={exibido}
              nomeVersao={nomeVersao}
              ultimoEmFoco={ultimoEmFoco}
              favoritado={favoritado}
              selecionado={selecionado}
              onAcoesVersiculo={abrirOuFecharAcoes}
              marcacoes={marcacoes ?? undefined}
              destaqueAtivo={destaqueAtivo?.id ?? null}
              onTocarDestaque={abrirDestaque}
              onEditarNota={editarNota}
              refTexto={refTexto}
              livroAberto={duasPaginas ? livroAberto : null}
              refColunas={refColunas}
            />
          ) : null}

          {exibido && (
            <nav
              aria-label="Capítulos"
              className={`mx-auto mt-6 flex max-w-2xl justify-between gap-2 font-sans text-sm lg:pointer-events-none lg:fixed lg:inset-x-0 lg:top-1/2 lg:mt-0 lg:-translate-y-1/2 lg:px-4 ${painelAoLado ? 'lg:max-w-7xl lg:pr-[calc(1rem+20rem+1.5rem)]' : 'lg:max-w-5xl'}`}
            >
              <BotaoCapitulo
                destino={voltarPagina ? null : exibido.anterior}
                onClick={anterior}
                rotulo={voltarPagina ? 'Páginas anteriores' : 'Capítulo anterior'}
                simbolo="‹"
              />
              <BotaoCapitulo
                destino={avancarPagina ? null : exibido.proximo}
                onClick={proximo}
                rotulo={avancarPagina ? 'Próximas páginas' : 'Próximo capítulo'}
                simbolo="›"
              />
            </nav>
          )}
          {exibido && duasPaginas && (
            <p aria-live="polite" className="text-tinta-suave mt-3 text-center font-sans text-xs">
              {rotuloPaginas(livroAberto.par, livroAberto.paginas)}
            </p>
          )}
        </div>

        {painelAberto && exibido && (
          <PainelCapitulo
            capitulo={exibido.capitulo}
            livro={exibido.livro}
            marcacoes={marcacoes ?? null}
            onIrPara={irParaVersiculo}
            onEditarNota={editarNota}
            onFechar={() => fecharPainel()}
          />
        )}

        {exibido && selecao !== null ? (
          <BarraSelecao
            ref={refBarraSelecao}
            ocupado={editar.isPending}
            avisoVersao={
              mostrarAvisoDestaque
                ? { sigla: exibido.capitulo.versaoId, onDispensar: dispensarAvisoDestaque }
                : undefined
            }
            onMarcar={marcar}
            onDesmarcar={sobrepoeDestaque ? desmarcarSelecao : undefined}
            onAdicionarColecao={() => abrirColecoes(passagemDoIntervalo(selecao))}
            onFechar={limparSelecao}
          />
        ) : exibido && selecionado !== null ? (
          <AcoesVersiculo
            rotulo={nomeVersiculo(selecionado)}
            favoritado={favoritado(selecionado)}
            onAlternarFavorito={() => alternarFavorito(selecionado)}
            onAnotar={() => anotarVersiculo(selecionado)}
            onAdicionarColecao={() => {
              const p = passagemDoVersiculo(selecionado);
              if (p) abrirColecoes(p);
            }}
            onRemoverMarcacao={
              temMarcacao(selecionado) ? () => removerMarcacaoDoVersiculo(selecionado) : undefined
            }
            onFechar={() => fecharAcoes()}
          />
        ) : exibido && destaqueAtivo ? (
          <BarraDestaque
            rotulo={rotuloDestaque(destaqueAtivo, exibido.livro.nome)}
            cor={destaqueAtivo.cor}
            ocupado={editar.isPending}
            onCor={(cor) => mudarCor(destaqueAtivo, cor)}
            onAnotar={() => anotarDestaque(destaqueAtivo)}
            onAdicionarColecao={() => abrirColecoes(passagemDoIntervalo(destaqueAtivo.intervalo))}
            onRemover={() => removerDestaque(destaqueAtivo)}
            onFechar={() => setBarra(null)}
          />
        ) : null}

        {editor && (
          <EditorAnotacao
            titulo={editor.titulo}
            inicial={editor.anotacao ?? null}
            ocupado={editarNotas.isPending}
            erro={erroEditor}
            onSalvar={salvarNota}
            onExcluir={editor.anotacao ? excluirNota : undefined}
            onFechar={() => fecharEditor()}
          />
        )}

        {paraColecao && exibido && (
          <DialogoColecoes
            passagem={paraColecao}
            nome={paraColecao.formatar(exibido.livro)}
            onAviso={(texto) => setAviso({ texto, erro: false })}
            onFechar={fecharColecoes}
          />
        )}

        <p role="status" className="sr-only">
          {aviso && !aviso.erro ? aviso.texto : ''}
        </p>
        {aviso?.erro && (
          <p
            role="alert"
            className="fixed inset-x-4 bottom-[calc(var(--base-inferior)+1rem)] z-30 mx-auto max-w-md rounded-md border border-red-300 bg-red-50 px-4 py-3 text-center font-sans text-sm text-red-800 shadow-lg"
          >
            {aviso.texto}{' '}
            <button type="button" className="underline" onClick={() => setAviso(null)}>
              Fechar
            </button>
          </p>
        )}
      </main>
    </>
  );
}

interface EditorAberto {
  titulo: string;
  /** Nova nota: versículo ou destaque. */
  alvo?: AlvoAnotacao;
  /** Edição. */
  anotacao?: Anotacao;
  /** Elemento que recebe o foco ao fechar. */
  foco: HTMLElement | null;
}

type BarraAberta =
  | { tipo: 'versiculo'; capitulo: string; versiculo: number }
  | { tipo: 'destaque'; capitulo: string; id: DestaqueId };

/** BL-04 — "Páginas 3–4 de 9", ou "Página 9 de 9" quando a última fica sozinha. */
function rotuloPaginas(par: number, paginas: number): string {
  const primeira = 2 * par + 1;
  const ultima = Math.min(primeira + 1, paginas);
  return primeira === ultima
    ? `Página ${primeira} de ${paginas}`
    : `Páginas ${primeira}–${ultima} de ${paginas}`;
}

/**
 * UC14 A2 — versículos inteiros cobertos por um trecho. Se ele termina no começo de um
 * versículo (offset 0), esse versículo não entra.
 */
function passagemDoIntervalo({ inicio, fim }: IntervaloTexto): Passagem {
  const ultimo = fim.offset === 0 && fim.numero > inicio.numero ? fim.numero - 1 : fim.numero;
  return Passagem.criar(inicio.versiculo, ultimo);
}

/** "João 3:16" ou "João 3:16–17". */
function rotuloDestaque(d: Destaque, nomeLivro: string): string {
  const { inicio, fim } = d.intervalo;
  const base = `${nomeLivro} ${d.capitulo.capitulo}:${inicio.numero}`;
  return fim.numero === inicio.numero ? base : `${base}–${fim.numero}`;
}

function BotaoCapitulo({
  destino,
  onClick,
  rotulo,
  simbolo,
}: {
  destino: Referencia | null;
  onClick: (() => void) | null;
  rotulo: string;
  simbolo: string;
}) {
  const { canon } = useDependencias();
  const nomeDestino = destino?.formatar(canon.livro(destino.livro));
  return (
    <button
      type="button"
      onClick={onClick ?? undefined}
      disabled={!onClick}
      aria-label={nomeDestino ? `${rotulo}: ${nomeDestino}` : rotulo}
      title={nomeDestino}
      className="pointer-events-auto flex size-11 items-center justify-center rounded-full border border-stone-300 bg-white text-2xl leading-none shadow-sm hover:bg-stone-50 disabled:opacity-35"
    >
      <span aria-hidden="true">{simbolo}</span>
    </button>
  );
}

function Mensagem({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="pagina-papel border-papel-borda mx-auto max-w-md rounded-sm border px-8 py-10 text-center shadow-xl">
      <h1 className="font-serif text-2xl">{titulo}</h1>
      <p className="text-tinta-suave mt-4 text-sm">{children}</p>
    </section>
  );
}

function ReferenciaInexistente() {
  return (
    <>
      <BarraSuperior />
      <main className="px-4 py-10">
        <Mensagem titulo="Referência não encontrada">
          Este endereço não corresponde a um capítulo da Bíblia.{' '}
          <Link to="/" className="text-primaria underline">
            Voltar à leitura
          </Link>
        </Mensagem>
      </main>
    </>
  );
}
