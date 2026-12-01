/**
 * Adapta um arquivo JSON da ARC no formato `[{ abbrev, name, chapters: string[][] }]`
 * para o formato embarcado do app (`public/dados/ARC/<LIVRO>.json`, `formato: 1`).
 *
 *   npm run dados:arc -- /caminho/para/ARC.json
 *
 * Preserva o texto original de cada versículo sem qualquer alteração.
 * A pasta `public/dados/ARC/` fica no `.gitignore` (uso local — ADR 0007).
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DADOS_CANON } from '../../src/dominio/biblia/dados-canon.ts';
import {
  DadosInvalidosError,
  FORMATO_EMBARCADO,
  type LivroEmbarcado,
  type VersiculoEmbarcado,
} from '../../src/infraestrutura/fontes/normalizar.ts';

const SIGLA = 'ARC';
const SAIDA = join(import.meta.dirname, '../../public/dados', SIGLA);

export interface LivroArcOrigem {
  readonly abbrev: string;
  readonly name: string;
  readonly chapters: readonly (readonly string[])[];
}

/**
 * Converte o array de 66 livros da ARC para o formato embarcado do app,
 * validando ordem canônica, quantidade de capítulos e integridade dos versículos,
 * sem alterar nenhum caractere do texto original.
 */
export function converterArc(origem: unknown): LivroEmbarcado[] {
  if (!Array.isArray(origem)) {
    throw new DadosInvalidosError('ARC: esperado um array JSON de livros.');
  }
  if (origem.length !== DADOS_CANON.length) {
    throw new DadosInvalidosError(`ARC: ${origem.length} livros; esperado ${DADOS_CANON.length}.`);
  }

  return DADOS_CANON.map(([codigo, nomeCanon, abbrevCanon, totalCapitulos], indice) => {
    const erro = (msg: string) => new DadosInvalidosError(`${codigo}: ${msg}`);
    const item = origem[indice] as Partial<LivroArcOrigem> | null | undefined;
    if (!item || typeof item !== 'object') {
      throw erro('registro de livro inválido.');
    }
    if (item.abbrev !== abbrevCanon || item.name !== nomeCanon) {
      throw erro(
        `livro inesperado na posição ${indice + 1}: "${String(item.abbrev)}" (${String(item.name)}); ` +
          `esperado "${abbrevCanon}" (${nomeCanon}).`,
      );
    }
    if (!Array.isArray(item.chapters)) {
      throw erro('campo "chapters" ausente ou inválido.');
    }
    if (item.chapters.length !== totalCapitulos) {
      throw erro(`${item.chapters.length} capítulos; esperado ${totalCapitulos}.`);
    }

    const capitulos = item.chapters.map((cap, ci) => {
      const numeroCap = ci + 1;
      if (!Array.isArray(cap) || cap.length === 0) {
        throw erro(`capítulo ${numeroCap} sem versículos.`);
      }
      return cap.map((texto, vi): VersiculoEmbarcado => {
        const numeroVers = vi + 1;
        if (typeof texto !== 'string' || texto.trim().length === 0) {
          throw erro(`${numeroCap}:${numeroVers} vazio ou inválido.`);
        }
        return [numeroVers, texto];
      });
    });

    return { formato: FORMATO_EMBARCADO, livro: codigo, capitulos };
  });
}

async function main() {
  const arquivo = process.argv[2];
  if (!arquivo) {
    throw new Error('Informe o caminho do ARC.json. Ex.: npm run dados:arc -- /caminho/ARC.json');
  }

  const bruto = (await readFile(arquivo, 'utf-8')).replace(/^\uFEFF/u, '');
  const livros = converterArc(JSON.parse(bruto) as unknown);

  await rm(SAIDA, { recursive: true, force: true });
  await mkdir(SAIDA, { recursive: true });
  for (const livro of livros) {
    await writeFile(join(SAIDA, `${livro.livro}.json`), JSON.stringify(livro) + '\n');
  }

  const capitulos = livros.reduce((soma, l) => soma + l.capitulos.length, 0);
  const versiculos = livros.reduce(
    (soma, l) => soma + l.capitulos.reduce((s, c) => s + c.length, 0),
    0,
  );
  console.log(
    `✔ ${livros.length} livros · ${capitulos} capítulos · ${versiculos} versículos → ${SAIDA}`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  await main();
}
