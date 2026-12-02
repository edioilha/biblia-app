/**
 * Composition Root (ADR 0006).
 * Único ponto que conhece as implementações concretas: instancia os adapters
 * de infraestrutura e os injeta nos casos de uso. A UI consome apenas o que
 * é exportado daqui.
 */
import {
  AbrirCapitulo,
  AbrirColecao,
  CriarColecao,
  EditarColecao,
  LerCapitulo,
  ListarColecoes,
  AlterarCorDestaque,
  AlternarFavorito,
  BuscarTexto,
  ConfigurarLeitura,
  CriarAnotacao,
  DesmarcarTexto,
  EditarAnotacao,
  EncerrarPlano,
  ExportarDados,
  ImportarDados,
  ImportarVersaoArquivo,
  IniciarPlano,
  MarcarDiaPlano,
  ObterLeiturasDoCapitulo,
  ObterPainelPlanos,
  ReagendarPlano,
  ExcluirAnotacao,
  InstalarVersao,
  ListarEstudos,
  ListarVersoes,
  ObterVersaoAtiva,
  RemoverVersao,
  TrocarVersao,
  MarcarTexto,
  ObterMarcacoesDoCapitulo,
  ObterPosicaoInicial,
  PrepararBusca,
  PrepararVersaoPadrao,
  RemoverDestaque,
  RemoverFavorito,
} from './aplicacao/casos-de-uso';
import { Canon, VersaoId } from './dominio/biblia';
import { BackupJson } from './infraestrutura/backup';
import {
  BancoApp,
  DexieAnotacaoRepository,
  DexieColecaoRepository,
  DexieDadosLeitor,
  DexieDestaqueRepository,
  DexieFavoritoRepository,
  DexieInscricaoRepository,
  DexiePreferenciasRepository,
  DexieTextoBiblicoRepository,
} from './infraestrutura/dexie';
import { ServicoBuscaWorker } from './infraestrutura/busca';
import {
  FonteBibliaData,
  FonteComposta,
  FonteEstatica,
  LeitorVersaoJson,
} from './infraestrutura/fontes';
import { PlanosPreDefinidos } from './infraestrutura/planos';
import { GeradorUuidV7, RelogioSistema } from './infraestrutura/sistema';
import { VersoesDisponiveis } from './infraestrutura/versoes';
import type { Dependencias } from './ui/contexto/Dependencias';

const canon = new Canon();
const versoesLocais = typeof __VERSOES_LOCAIS__ !== 'undefined' ? __VERSOES_LOCAIS__ : [];
// ADR 0007: BLIVRE embarcada (RF07.1); TB e ALM1911 instaláveis (UC09); locais só se existirem em disco.
const catalogo = new VersoesDisponiveis(versoesLocais);
const padrao = catalogo.padrao();
const db = new BancoApp();
const texto = new DexieTextoBiblicoRepository(db, canon);
const preferencias = new DexiePreferenciasRepository(db, canon);
const favoritos = new DexieFavoritoRepository(db, canon);
const destaques = new DexieDestaqueRepository(db, canon);
const anotacoes = new DexieAnotacaoRepository(db, canon);
const inscricoes = new DexieInscricaoRepository(db);
const colecoes = new DexieColecaoRepository(db, canon);
const planos = new PlanosPreDefinidos(canon);
const relogio = new RelogioSistema();
const gerador = new GeradorUuidV7();
const fonte = new FonteEstatica(import.meta.env.BASE_URL);
const fonteInstalacao = new FonteComposta(
  new FonteBibliaData(canon),
  new Map(versoesLocais.map((sigla) => [VersaoId.de(sigla), fonte] as const)),
);
// ADR 0005: índice e consultas num Web Worker (criado na primeira chamada).
const busca = new ServicoBuscaWorker(
  canon,
  () =>
    new Worker(new URL('./infraestrutura/busca/busca.worker.ts', import.meta.url), {
      type: 'module',
      name: 'busca',
    }),
);

const versaoAtiva = new ObterVersaoAtiva(catalogo, preferencias, texto);
const leitorVersao = new LeitorVersaoJson(canon);
// UC11: o arquivo de backup guarda os mesmos registros do banco.
const dadosLeitor = new DexieDadosLeitor(db, canon);
const formatoBackup = new BackupJson(canon);

export const dependencias: Dependencias = {
  canon,
  abrirCapitulo: new AbrirCapitulo(canon, texto, preferencias, padrao.id),
  obterMarcacoesDoCapitulo: new ObterMarcacoesDoCapitulo(favoritos, destaques, anotacoes),
  alternarFavorito: new AlternarFavorito(favoritos, relogio, gerador),
  removerFavorito: new RemoverFavorito(favoritos),
  marcarTexto: new MarcarTexto(texto, destaques, favoritos, relogio, gerador),
  desmarcarTexto: new DesmarcarTexto(texto, destaques, gerador),
  removerDestaque: new RemoverDestaque(destaques),
  alterarCorDestaque: new AlterarCorDestaque(texto, destaques, gerador),
  criarAnotacao: new CriarAnotacao(anotacoes, relogio, gerador),
  editarAnotacao: new EditarAnotacao(anotacoes, relogio),
  excluirAnotacao: new ExcluirAnotacao(anotacoes),
  obterPosicaoInicial: new ObterPosicaoInicial(canon, preferencias),
  prepararVersaoPadrao: new PrepararVersaoPadrao(canon, fonte, texto, padrao.id),
  buscarTexto: new BuscarTexto(busca),
  prepararBusca: new PrepararBusca(busca),
  listarEstudos: new ListarEstudos(canon, texto, favoritos, destaques, anotacoes),
  obterPainelPlanos: new ObterPainelPlanos(planos, inscricoes, relogio),
  iniciarPlano: new IniciarPlano(planos, inscricoes, gerador),
  marcarDiaPlano: new MarcarDiaPlano(inscricoes),
  reagendarPlano: new ReagendarPlano(inscricoes, relogio),
  encerrarPlano: new EncerrarPlano(inscricoes),
  obterLeiturasDoCapitulo: new ObterLeiturasDoCapitulo(planos, inscricoes, relogio),
  obterVersaoAtiva: versaoAtiva,
  listarVersoes: new ListarVersoes(catalogo, texto, versaoAtiva),
  instalarVersao: new InstalarVersao(canon, catalogo, fonteInstalacao, texto, busca),
  importarVersaoArquivo: new ImportarVersaoArquivo(canon, catalogo, leitorVersao, texto, busca),
  trocarVersao: new TrocarVersao(canon, catalogo, texto, preferencias),
  removerVersao: new RemoverVersao(catalogo, texto, preferencias, busca),
  exportarDados: new ExportarDados(dadosLeitor, formatoBackup, relogio),
  importarDados: new ImportarDados(dadosLeitor, formatoBackup),
  configurarLeitura: new ConfigurarLeitura(canon, preferencias, padrao.id),
  listarColecoes: new ListarColecoes(colecoes),
  abrirColecao: new AbrirColecao(colecoes, texto),
  criarColecao: new CriarColecao(colecoes, relogio, gerador),
  editarColecao: new EditarColecao(colecoes, relogio),
  lerCapitulo: new LerCapitulo(texto),
};
