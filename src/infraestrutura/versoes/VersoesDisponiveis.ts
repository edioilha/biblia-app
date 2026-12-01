import type { CatalogoVersoes } from '../../aplicacao/portas';
import { Versao, VersaoId } from '../../dominio/biblia';

const ORIGEM = 'https://github.com/Projeto-Euaggelion/biblia.data';

const VERSOES_PUBLICAS: readonly Versao[] = [
  new Versao(VersaoId.de('BLIVRE'), 'Bíblia Livre', 2018, 'Domínio público', ORIGEM, true),
  new Versao(
    VersaoId.de('TB'),
    'Tradução Brasileira',
    1917,
    'Domínio público',
    ORIGEM,
    false,
    '',
    6,
  ),
  new Versao(
    VersaoId.de('ALM1911'),
    'Almeida 1911',
    1911,
    'Domínio público',
    ORIGEM,
    false,
    'ortografia antiga',
    6,
  ),
];

/** Metadados de versões opcionais presentes apenas em `public/dados/` local (não versionadas). */
const VERSOES_LOCAIS: Readonly<Record<string, Versao>> = {
  ARC: new Versao(
    VersaoId.de('ARC'),
    'Almeida Revista e Corrigida',
    2009,
    'Uso local',
    '',
    false,
    'arquivo local',
    4,
  ),
  ARA: new Versao(
    VersaoId.de('ARA'),
    'Almeida Revista e Atualizada',
    1993,
    'Uso local',
    '',
    false,
    'arquivo local',
    4,
  ),
};

/**
 * Catálogo de versões (ADR 0007): lista explícita das traduções em domínio público do
 * biblia.data. A BLIVRE vem com o app (RF07.1); as demais são instaladas (UC09).
 * `locais` habilita versões geradas localmente em `public/dados/<SIGLA>/` (ignoradas no git).
 * `tamanhoMb` é o download aproximado dos 66 arquivos.
 */
export class VersoesDisponiveis implements CatalogoVersoes {
  private readonly versoes: readonly Versao[];

  constructor(locais: readonly string[] = []) {
    const extras = locais
      .map((sigla) => VERSOES_LOCAIS[sigla])
      .filter((v): v is Versao => v !== undefined);
    this.versoes = [...VERSOES_PUBLICAS, ...extras];
  }

  todas(): readonly Versao[] {
    return this.versoes;
  }

  padrao(): Versao {
    const padrao = this.versoes.find((v) => v.padrao);
    if (!padrao) throw new Error('Catálogo sem versão padrão.');
    return padrao;
  }

  porId(id: VersaoId): Versao | null {
    return this.versoes.find((v) => v.id === id) ?? null;
  }
}
