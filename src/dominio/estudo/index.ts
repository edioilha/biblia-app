export {
  Anotacao,
  AnotacaoId,
  AnotacaoIdInvalidoError,
  AnotacaoInvalidaError,
  ModoExibicao,
  TAMANHO_MAXIMO_ANOTACAO,
} from './Anotacao';
export {
  Colecao,
  ColecaoId,
  ColecaoIdInvalidoError,
  ColecaoInvalidaError,
  TAMANHO_MAXIMO_TITULO_COLECAO,
  type PosicaoNaColecao,
} from './Colecao';
export { Passagem, PassagemInvalidaError } from './Passagem';
export { CorDestaque, CorDestaqueInvalidaError } from './CorDestaque';
export { Destaque, DestaqueId, DestaqueIdInvalidoError, DestaqueInvalidoError } from './Destaque';
export { Favorito, FavoritoId, FavoritoIdInvalidoError, FavoritoInvalidoError } from './Favorito';
export {
  IntervaloTexto,
  IntervaloTextoInvalidoError,
  PosicaoTexto,
  type Faixa,
} from './IntervaloTexto';
export { MarcacoesDoCapitulo, type FaixaDestacada, type NotaAncorada } from './MarcacoesDoCapitulo';
export { SobreposicaoDestaques, type AlteracoesDestaques } from './SobreposicaoDestaques';
export { TextoDoCapitulo } from './TextoDoCapitulo';
export {
  AbaEstudos,
  ConsultaEstudos,
  ConsultaEstudosInvalidaError,
  OrdemEstudos,
  TAMANHO_PAGINA_ESTUDOS,
  dataDaMarcacao,
  referenciaDaMarcacao,
  type ItemEstudo,
  type MarcacaoEstudo,
  type OpcoesConsultaEstudos,
} from './ConsultaEstudos';
