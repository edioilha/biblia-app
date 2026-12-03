import type { Aviso } from './useAvisoLeitura';

export function AvisoLeitura({ aviso, onFechar }: { aviso: Aviso | null; onFechar: () => void }) {
  return (
    <>
      <p role="status" className="sr-only">
        {aviso && !aviso.erro ? aviso.texto : ''}
      </p>
      {aviso?.erro && (
        <p
          role="alert"
          className="fixed inset-x-4 bottom-[calc(var(--base-inferior)+1rem)] z-30 mx-auto max-w-md rounded-md border border-red-300 bg-red-50 px-4 py-3 text-center font-sans text-sm text-red-800 shadow-lg"
        >
          {aviso.texto}{' '}
          <button type="button" className="underline" onClick={onFechar}>
            Fechar
          </button>
        </p>
      )}
    </>
  );
}
