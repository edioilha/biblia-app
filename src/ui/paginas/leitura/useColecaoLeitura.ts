import { useState } from 'react';
import type { CapituloAberto } from '../../../aplicacao/casos-de-uso';
import { Passagem, type IntervaloTexto } from '../../../dominio/estudo';
import { idBotaoVersiculo } from '../../componentes/idsVersiculo';
import { passagemDoIntervalo } from './rotulos';
import type { BarraLeitura } from './useBarraLeitura';

/** UC14 A2 — adicionar o versículo, a seleção ou o destaque a uma coleção. */
export function useColecaoLeitura({
  exibido,
  barra,
  limparSelecao,
}: {
  exibido: CapituloAberto | null;
  barra: Pick<BarraLeitura, 'fechar'>;
  limparSelecao: () => void;
}) {
  const [passagem, setPassagem] = useState<Passagem | null>(null);

  const abrir = (p: Passagem) => {
    barra.fechar();
    limparSelecao();
    setPassagem(p);
  };

  return {
    passagem,
    abrirDoIntervalo: (intervalo: IntervaloTexto) => abrir(passagemDoIntervalo(intervalo)),
    abrirDoVersiculo: (versiculo: number) => {
      const alvo = exibido?.capitulo.versiculo(versiculo)?.referencia;
      if (alvo) abrir(Passagem.criar(alvo));
    },
    fechar: () => {
      const versiculo = passagem?.primeiro;
      setPassagem(null);
      // Depois de o <dialog> desmontar (com ele aberto, a página é inerte).
      setTimeout(() => {
        if (versiculo) document.getElementById(idBotaoVersiculo(versiculo))?.focus();
      }, 0);
    },
  };
}
