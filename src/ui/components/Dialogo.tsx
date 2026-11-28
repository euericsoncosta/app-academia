import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  aberto: boolean;
  titulo: string;
  children?: ReactNode;
  acoes: ReactNode;
  onFechar(): void;
}

/** Diálogo modal acessível com <dialog> nativo. */
export function Dialogo({ aberto, titulo, children, acoes, onFechar }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (aberto && !d.open) d.showModal();
    if (!aberto && d.open) d.close();
  }, [aberto]);
  return (
    <dialog ref={ref} onClose={onFechar} aria-labelledby="dialogo-titulo">
      <div className="pilha">
        <h2 id="dialogo-titulo">{titulo}</h2>
        {children}
        <div className="pilha" style={{ marginTop: 'var(--sp-2)' }}>
          {acoes}
        </div>
      </div>
    </dialog>
  );
}
