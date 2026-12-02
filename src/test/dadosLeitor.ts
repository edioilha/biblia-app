/** Utilitários de teste para o backup (UC11): favoritos, inscrições e coleções previsíveis. */
import { Referencia } from '../dominio/biblia';
import { Colecao, ColecaoId, Favorito, FavoritoId, Passagem } from '../dominio/estudo';
import { DataLocal, InscricaoId, InscricaoPlano, PlanoId } from '../dominio/planos';
import { canon } from './destaques';

export const idFavorito = (n: number) =>
  FavoritoId.de(`00000000-0000-7000-8000-00000000f${String(n).padStart(3, '0')}`);

/** Favorito em `versiculo` ("Jo 3:16"), criado em 2026-11-22 09:0n. */
export const favorito = (n: number, versiculo: string) =>
  Favorito.criar(
    idFavorito(n),
    Referencia.parse(versiculo, canon),
    new Date(Date.UTC(2026, 10, 22, 9, n)),
  );

export const idInscricao = (n: number) =>
  InscricaoId.de(`00000000-0000-7000-8000-00000000c${String(n).padStart(3, '0')}`);

/** Inscrição no plano de 31 dias, iniciada em 2026-11-01, com os dias concluídos. */
export const inscricao = (n: number, dias: number[] = [], plano = 'salmos-proverbios-31') =>
  InscricaoPlano.criar(idInscricao(n), PlanoId.de(plano), 31, DataLocal.iso('2026-11-01'), dias);

export const idColecao = (n: number) =>
  ColecaoId.de(`00000000-0000-7000-8000-00000000b${String(n).padStart(3, '0')}`);

/** Passagem a partir de "Sl 34:9" + último versículo opcional. */
export const passagem = (inicio: string, ultimo?: number) =>
  Passagem.criar(Referencia.parse(inicio, canon), ultimo);

/** Coleção criada em 2026-11-22 08:0n com as passagens ("Sl 34:9-10", "Jo 1:1"). */
export const colecao = (n: number, titulo: string, passagens: string[] = [], minuto = n) =>
  Colecao.nova(
    idColecao(n),
    titulo,
    new Date(Date.UTC(2026, 10, 22, 8, minuto)),
    passagens.map((p) => {
      const [, ref = p, ultimo] = /^(.*?)(?:-(\d+))?$/u.exec(p) ?? [];
      return passagem(ref, ultimo === undefined ? undefined : Number(ultimo));
    }),
  );
