import { useState } from 'react';

export interface Aviso {
  texto: string;
  erro: boolean;
}

/** Aviso da leitura: sucesso vai para o leitor de tela; erro aparece na tela até fechar. */
export function useAvisoLeitura() {
  const [aviso, setAviso] = useState<Aviso | null>(null);
  return {
    aviso,
    avisar: (texto: string) => setAviso({ texto, erro: false }),
    avisarErro: (texto: string) => setAviso({ texto, erro: true }),
    fechar: () => setAviso(null),
  };
}

export type Avisos = ReturnType<typeof useAvisoLeitura>;
