interface Props {
  rotulo: string;
  descricao?: string;
  ligado: boolean;
  onMudar(v: boolean): void;
}

export function Interruptor({ rotulo, descricao, ligado, onMudar }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      className="interruptor"
      onClick={() => onMudar(!ligado)}
    >
      <span className="pilha" style={{ gap: 0 }}>
        <span style={{ fontWeight: 600 }}>{rotulo}</span>
        {descricao && <span className="muted pequeno">{descricao}</span>}
      </span>
      <span className="interruptor__trilho" aria-hidden="true" />
    </button>
  );
}
