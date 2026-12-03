import { useEffect, useMemo, useRef } from 'react';
import { Link, useParams } from 'react-router';
import type { Referencia } from '../../dominio/biblia';
import { AcoesVersiculo } from '../componentes/AcoesVersiculo';
import { BarraDestaque, BarraSelecao } from '../componentes/BarrasMarcaTexto';
import { BarraSuperior } from '../componentes/BarraSuperior';
import { DialogoColecoes } from '../componentes/DialogoColecoes';
import { EditorAnotacao } from '../componentes/EditorAnotacao';
import { FaixaColecao } from '../componentes/FaixaColecao';
import { FaixaPlano } from '../componentes/FaixaPlano';
import { PaginaPapel } from '../componentes/PaginaPapel';
import { PainelCapitulo } from '../componentes/PainelCapitulo';
import { PainelLeitura } from '../componentes/PainelLeitura';
import { SeletorReferencia } from '../componentes/SeletorReferencia';
import { useDependencias } from '../contexto/Dependencias';
import { useCapitulo } from '../hooks/useCapitulo';
import { useMarcacoes } from '../hooks/useMarcacoes';
import { useLeiturasDoCapitulo } from '../hooks/usePlanos';
import { useSelecaoTexto } from '../hooks/useSelecaoTexto';
import { useVersaoAtiva } from '../hooks/useVersoes';
import { referenciaDaRota } from '../rotas';
import { AvisoLeitura } from './leitura/AvisoLeitura';
import { BotaoPainelEstudos } from './leitura/BotaoPainelEstudos';
import { rotuloDestaque, rotuloPaginas } from './leitura/rotulos';
import { useAvisoLeitura } from './leitura/useAvisoLeitura';
import { useBarraLeitura } from './leitura/useBarraLeitura';
import { useColecaoLeitura } from './leitura/useColecaoLeitura';
import { useDestaquesLeitura } from './leitura/useDestaquesLeitura';
import { useFavoritosLeitura } from './leitura/useFavoritosLeitura';
import { useNavegacaoLeitura } from './leitura/useNavegacaoLeitura';
import { useNotaLeitura } from './leitura/useNotaLeitura';
import { usePainelEstudos } from './leitura/usePainelEstudos';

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

/**
 * Compõe a leitura do capítulo. Cada assunto (navegação, barras, favoritos, destaques,
 * notas, coleções, painel e avisos) fica num hook em `./leitura/`.
 */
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
  const { aberto: exibido, erro, carregando } = useCapitulo(ref);
  const capituloExibido = exibido?.capitulo.referencia ?? null;

  const botaoPainel = useRef<HTMLButtonElement>(null);
  const painel = usePainelEstudos(botaoPainel);
  const [refColunas, nav] = useNavegacaoLeitura(ref, exibido, painel);
  const painelAoLado = painel.aberto && nav.lateral;
  // BL-04 — com o livro aberto, a área cresce até caber as duas folhas inteiras.
  const larguraArea = nav.duasPaginas
    ? painelAoLado
      ? 'area-livro-painel'
      : 'area-livro'
    : painelAoLado
      ? 'max-w-7xl'
      : 'max-w-5xl';
  // Setas: no celular, coladas à página; a partir de lg, fixas nas bordas da área.
  const larguraSetas = nav.duasPaginas
    ? larguraArea
    : painelAoLado
      ? 'max-w-2xl lg:max-w-7xl'
      : 'max-w-2xl lg:max-w-5xl';

  const titulo = ref.doCapitulo().formatar(canon.livro(ref.livro));
  useEffect(() => {
    document.title = `${titulo} · Bíblia App`;
  }, [titulo]);

  // Marcações do capítulo exibido (UC04, UC05).
  const marcacoes = useMarcacoes(exibido?.capitulo ?? null);
  const leiturasDoPlano = useLeiturasDoCapitulo(capituloExibido);
  const avisos = useAvisoLeitura();
  const barra = useBarraLeitura(capituloExibido, marcacoes);

  // UC05 — seleção de texto; selecionar fecha as outras barras.
  const refTexto = useRef<HTMLDivElement>(null);
  const refBarraSelecao = useRef<HTMLDivElement>(null);
  const { selecao, limpar: limparSelecao } = useSelecaoTexto(
    refTexto,
    refBarraSelecao,
    exibido?.capitulo ?? null,
    barra.fechar,
  );

  const nomeVersiculo = (versiculo: number) => {
    const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
    return alvo ? alvo.formatar(canon.livro(alvo.livro)) : '';
  };
  const favoritos = useFavoritosLeitura({
    exibido,
    marcacoes,
    nomeVersiculo,
    avisos,
    aoAlternar: barra.fecharAcoes,
  });
  const destaques = useDestaquesLeitura({
    exibido,
    marcacoes,
    selecao,
    limparSelecao,
    barra,
    nomeVersiculo,
    avisos,
  });
  const notas = useNotaLeitura({ exibido, barra, nomeVersiculo, avisos });
  const colecao = useColecaoLeitura({ exibido, barra, limparSelecao });

  const abrirOuFecharAcoes = (versiculo: number) => {
    if (versiculo === barra.selecionado) barra.fecharAcoes();
    else if (capituloExibido) {
      limparSelecao();
      barra.abrirVersiculo(versiculo);
    }
  };

  const { selecionado, destaqueAtivo } = barra;
  const algumaBarra = selecionado !== null || destaqueAtivo !== null || selecao !== null;
  const folgaInferior =
    painel.aberto && !nav.lateral ? 'pb-[min(60dvh,32rem)]' : algumaBarra ? 'pb-28 sm:pb-28' : '';

  return (
    <>
      <BarraSuperior faixa={nav.contextoColecao && <FaixaColecao contexto={nav.contextoColecao} />}>
        <SeletorReferencia atual={ref} />
        <span
          className="border-papel-borda rounded-md border bg-white px-3 py-1.5 text-sm"
          title={nomeVersao}
        >
          {sigla}
        </span>
        <BotaoPainelEstudos ref={botaoPainel} aberto={painel.aberto} onClick={painel.alternar} />
        <PainelLeitura />
      </BarraSuperior>
      <FaixaPlano leituras={leiturasDoPlano} />

      <main
        className={`relative mx-auto px-2 py-6 sm:px-4 sm:py-10 ${painelAoLado ? 'grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-6' : ''} ${larguraArea} ${folgaInferior}`}
        onTouchStart={nav.toque.onTouchStart}
        onTouchEnd={nav.toque.onTouchEnd}
        aria-busy={carregando}
      >
        <div className={painelAoLado || nav.duasPaginas ? 'px-14' : undefined}>
          {erro ? (
            <Mensagem titulo="Não foi possível abrir o capítulo">{erro.message}</Mensagem>
          ) : exibido ? (
            <PaginaPapel
              aberto={exibido}
              nomeVersao={nomeVersao}
              ultimoEmFoco={nav.ultimoEmFoco}
              favoritado={favoritos.favoritado}
              selecionado={selecionado}
              onAcoesVersiculo={abrirOuFecharAcoes}
              marcacoes={marcacoes ?? undefined}
              destaqueAtivo={destaqueAtivo?.id ?? null}
              onTocarDestaque={barra.abrirDestaque}
              onEditarNota={notas.editarNota}
              refTexto={refTexto}
              livroAberto={nav.duasPaginas ? nav.livroAberto : null}
              refColunas={refColunas}
            />
          ) : null}

          {exibido && (
            <nav
              aria-label="Capítulos"
              className={`mx-auto mt-6 flex justify-between gap-2 font-sans text-sm lg:pointer-events-none lg:fixed lg:inset-x-0 lg:top-1/2 lg:mt-0 lg:-translate-y-1/2 lg:px-4 ${painelAoLado ? 'lg:pr-[calc(1rem+20rem+1.5rem)]' : ''} ${larguraSetas}`}
            >
              <BotaoCapitulo
                destino={nav.voltarPagina ? null : exibido.anterior}
                onClick={nav.anterior}
                rotulo={nav.voltarPagina ? 'Páginas anteriores' : 'Capítulo anterior'}
                simbolo="‹"
              />
              <BotaoCapitulo
                destino={nav.avancarPagina ? null : exibido.proximo}
                onClick={nav.proximo}
                rotulo={nav.avancarPagina ? 'Próximas páginas' : 'Próximo capítulo'}
                simbolo="›"
              />
            </nav>
          )}
          {exibido && nav.duasPaginas && (
            <p aria-live="polite" className="text-tinta-suave mt-3 text-center font-sans text-xs">
              {rotuloPaginas(nav.livroAberto.par, nav.livroAberto.paginas)}
            </p>
          )}
        </div>

        {painel.aberto && exibido && (
          <PainelCapitulo
            capitulo={exibido.capitulo}
            livro={exibido.livro}
            marcacoes={marcacoes ?? null}
            onIrPara={nav.irParaVersiculo}
            onEditarNota={notas.editarNota}
            onFechar={() => painel.fechar()}
          />
        )}

        {exibido && selecao !== null ? (
          <BarraSelecao
            ref={refBarraSelecao}
            ocupado={destaques.ocupado}
            avisoVersao={destaques.avisoVersao}
            onMarcar={destaques.marcar}
            onDesmarcar={destaques.selecaoSobrepoeDestaque ? destaques.desmarcarSelecao : undefined}
            onAdicionarColecao={() => colecao.abrirDoIntervalo(selecao)}
            onFechar={limparSelecao}
          />
        ) : exibido && selecionado !== null ? (
          <AcoesVersiculo
            rotulo={nomeVersiculo(selecionado)}
            favoritado={favoritos.favoritado(selecionado)}
            onAlternarFavorito={() => favoritos.alternar(selecionado)}
            onAnotar={() => notas.anotarVersiculo(selecionado)}
            onAdicionarColecao={() => colecao.abrirDoVersiculo(selecionado)}
            onRemoverMarcacao={
              destaques.temMarcacao(selecionado)
                ? () => destaques.removerDoVersiculo(selecionado)
                : undefined
            }
            onFechar={() => barra.fecharAcoes()}
          />
        ) : exibido && destaqueAtivo ? (
          <BarraDestaque
            rotulo={rotuloDestaque(destaqueAtivo, exibido.livro.nome)}
            cor={destaqueAtivo.cor}
            ocupado={destaques.ocupado}
            onCor={(cor) => destaques.mudarCor(destaqueAtivo, cor)}
            onAnotar={() => notas.anotarDestaque(destaqueAtivo)}
            onAdicionarColecao={() => colecao.abrirDoIntervalo(destaqueAtivo.intervalo)}
            onRemover={() => destaques.remover(destaqueAtivo)}
            onFechar={barra.fechar}
          />
        ) : null}

        {notas.editor && (
          <EditorAnotacao
            titulo={notas.editor.titulo}
            inicial={notas.editor.anotacao ?? null}
            ocupado={notas.ocupado}
            erro={notas.erro}
            onSalvar={notas.salvar}
            onExcluir={notas.editor.anotacao ? notas.excluir : undefined}
            onFechar={notas.fechar}
          />
        )}

        {colecao.passagem && exibido && (
          <DialogoColecoes
            passagem={colecao.passagem}
            nome={colecao.passagem.formatar(exibido.livro)}
            onAviso={avisos.avisar}
            onFechar={colecao.fechar}
          />
        )}

        <AvisoLeitura aviso={avisos.aviso} onFechar={avisos.fechar} />
      </main>
    </>
  );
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
