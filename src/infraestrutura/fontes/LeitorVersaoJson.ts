import { ArquivoVersaoInvalidoError } from '../../aplicacao/casos-de-uso';
import type { ArquivoVersao, LeitorArquivoVersao, LivroImportado } from '../../aplicacao/portas';
import type { Canon, Livro } from '../../dominio/biblia';

type Registro = Record<string, unknown>;

function ehObjeto(valor: unknown): valor is Registro {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

/** Normaliza apenas rótulos (nome/abreviação) para comparar com o cânon; nunca altera versículos. */
function normalizarRotulo(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/gu, ' ')
    .trim();
}

function extrairListaLivros(dados: unknown): unknown[] {
  if (Array.isArray(dados)) return dados;
  if (ehObjeto(dados)) {
    if (Array.isArray(dados.livros)) return dados.livros;
    if (Array.isArray(dados.books)) return dados.books;
  }
  throw new ArquivoVersaoInvalidoError(
    'Formato não reconhecido: esperado um arquivo JSON com os 66 livros da Bíblia.',
  );
}

function conferirIdentificacao(item: Registro, esperado: Livro, erro: (m: string) => Error): void {
  if (typeof item.code === 'string') {
    if (item.code !== esperado.codigo.valor) {
      throw erro(`código inesperado "${item.code}" (esperado "${esperado.codigo.valor}").`);
    }
    return;
  }
  if (typeof item.livro === 'string') {
    if (item.livro !== esperado.codigo.valor) {
      throw erro(`código inesperado "${item.livro}" (esperado "${esperado.codigo.valor}").`);
    }
    return;
  }

  const abbrev = typeof item.abbrev === 'string' ? normalizarRotulo(item.abbrev) : null;
  const nome = typeof item.name === 'string' ? normalizarRotulo(item.name) : null;
  const abbrevEsperada = normalizarRotulo(esperado.abreviacao);
  const nomeEsperado = normalizarRotulo(esperado.nome);

  if (abbrev !== null || nome !== null) {
    const abbrevOk = abbrev !== null && abbrev === abbrevEsperada;
    const nomeOk =
      nome !== null &&
      (nome === nomeEsperado ||
        nomeEsperado.startsWith(`${nome} `) ||
        nome.startsWith(`${nomeEsperado} `));
    if (!abbrevOk && !nomeOk) {
      throw erro(
        `livro fora de ordem na posição ${esperado.ordem}: encontrado "${String(item.name ?? item.abbrev)}" (esperado "${esperado.nome}").`,
      );
    }
  }
}

function lerCapitulosSimples(
  chapters: unknown[],
  erro: (m: string) => Error,
): [number, string][][] {
  return chapters.map((cap, ci) => {
    const numCap = ci + 1;
    if (!Array.isArray(cap) || cap.length === 0) {
      throw erro(`capítulo ${numCap} sem versículos.`);
    }
    return cap.map((texto, vi): [number, string] => {
      const numVers = vi + 1;
      if (typeof texto !== 'string' || texto.trim().length === 0) {
        throw erro(`versículo ${numCap}:${numVers} vazio ou inválido.`);
      }
      return [numVers, texto];
    });
  });
}

function lerCapitulosBibliaData(
  chapters: unknown[],
  erro: (m: string) => Error,
): [number, string][][] {
  return chapters.map((cap, ci) => {
    const numCap = ci + 1;
    if (!ehObjeto(cap) || cap.number !== numCap || !Array.isArray(cap.verses)) {
      throw erro(`capítulo ${numCap} inválido ou fora de ordem.`);
    }
    if (cap.verses.length === 0) throw erro(`capítulo ${numCap} sem versículos.`);
    let anterior = 0;
    return cap.verses.map((v): [number, string] => {
      if (
        !ehObjeto(v) ||
        typeof v.number !== 'number' ||
        !Number.isInteger(v.number) ||
        v.number <= anterior
      ) {
        throw erro(`versículo fora de ordem no capítulo ${numCap}.`);
      }
      if (typeof v.text !== 'string' || v.text.trim().length === 0) {
        throw erro(`versículo ${numCap}:${v.number} vazio ou inválido.`);
      }
      anterior = v.number;
      return [v.number, v.text];
    });
  });
}

function lerCapitulosEmbarcados(
  capitulos: unknown[],
  erro: (m: string) => Error,
): [number, string][][] {
  return capitulos.map((cap, ci) => {
    const numCap = ci + 1;
    if (!Array.isArray(cap) || cap.length === 0) {
      throw erro(`capítulo ${numCap} sem versículos.`);
    }
    let anterior = 0;
    return cap.map((entrada): [number, string] => {
      if (!Array.isArray(entrada) || entrada.length !== 2) {
        throw erro(`versículo inválido no capítulo ${numCap}.`);
      }
      const [numero, texto] = entrada as [unknown, unknown];
      if (typeof numero !== 'number' || !Number.isInteger(numero) || numero <= anterior) {
        throw erro(`versículo fora de ordem no capítulo ${numCap}.`);
      }
      if (typeof texto !== 'string' || texto.trim().length === 0) {
        throw erro(`versículo ${numCap}:${numero} vazio ou inválido.`);
      }
      anterior = numero;
      return [numero, texto];
    });
  });
}

function lerCapitulos(
  item: Registro,
  esperado: Livro,
  erro: (m: string) => Error,
): [number, string][][] {
  if (Array.isArray(item.chapters)) {
    if (item.chapters.length !== esperado.totalCapitulos) {
      throw erro(`${item.chapters.length} capítulos; esperado ${esperado.totalCapitulos}.`);
    }
    const primeiro = item.chapters[0];
    if (Array.isArray(primeiro)) return lerCapitulosSimples(item.chapters, erro);
    if (ehObjeto(primeiro)) return lerCapitulosBibliaData(item.chapters, erro);
    throw erro('formato de capítulos não reconhecido.');
  }

  if (Array.isArray(item.capitulos)) {
    if (item.formato !== undefined && item.formato !== 1) {
      throw erro(`formato ${String(item.formato)} não suportado.`);
    }
    if (item.capitulos.length !== esperado.totalCapitulos) {
      throw erro(`${item.capitulos.length} capítulos; esperado ${esperado.totalCapitulos}.`);
    }
    return lerCapitulosEmbarcados(item.capitulos, erro);
  }

  throw erro('campo de capítulos ausente.');
}

/**
 * BL-15 — Lê um arquivo JSON completo de tradução enviado pelo leitor e converte em
 * `LivroImportado[]` validado contra o cânon, **sem alterar nenhum caractere dos versículos**.
 *
 * Aceita:
 * - Array de 66 livros `{ abbrev, name, chapters: string[][] }` (ex.: ARC.json);
 * - Array de 66 livros no formato canônico `biblia.data` (`{ code, chapters: [{ number, verses }] }`);
 * - Array de 66 livros no formato embarcado (`{ formato: 1, livro, capitulos: [[n, texto]] }`).
 */
export class LeitorVersaoJson implements LeitorArquivoVersao {
  constructor(private readonly canon: Canon) {}

  ler(conteudo: string): ArquivoVersao {
    let dados: unknown;
    try {
      dados = JSON.parse(conteudo.replace(/^\uFEFF/u, '')) as unknown;
    } catch {
      throw new ArquivoVersaoInvalidoError('O arquivo não é um JSON válido.');
    }

    const lista = extrairListaLivros(dados);
    const esperados = this.canon.livros();
    if (lista.length !== esperados.length) {
      throw new ArquivoVersaoInvalidoError(
        `O arquivo tem ${lista.length} livros; uma tradução completa precisa ter ${esperados.length}.`,
      );
    }

    let totalCapitulos = 0;
    let totalVersiculos = 0;

    const livros: LivroImportado[] = esperados.map((esperado, i) => {
      const erro = (msg: string) =>
        new ArquivoVersaoInvalidoError(`${esperado.nome} (${esperado.codigo.valor}): ${msg}`);
      const item = lista[i];
      if (!ehObjeto(item)) throw erro('registro de livro inválido.');

      conferirIdentificacao(item, esperado, erro);
      const capitulos = lerCapitulos(item, esperado, erro);

      totalCapitulos += capitulos.length;
      for (const cap of capitulos) totalVersiculos += cap.length;

      return { livro: esperado.codigo, capitulos };
    });

    return { livros, totalCapitulos, totalVersiculos };
  }
}
