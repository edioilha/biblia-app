import { useEffect } from 'react';
import { useConfiguracaoLeitura } from '../hooks/useConfiguracaoLeitura';
import { aplicarNoDocumento } from '../tema';

/** UC12 — aplica a configuração salva (tema, tamanho, largura, fonte e folha) ao `<html>`. */
export function AplicarTema() {
  const leitura = useConfiguracaoLeitura();
  useEffect(() => {
    if (leitura) aplicarNoDocumento(leitura);
  }, [leitura]);
  return null;
}
