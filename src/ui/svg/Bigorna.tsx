/** Mascote "Bigorna": kettlebell geométrico. Só usa tokens (primary, surfaceAlt, bg). */
export type Expressao = 'neutro' | 'animado' | 'cansado' | 'comemorando';

const P = 'var(--color-primary)';
const S = 'var(--color-surface-alt)';
const B = 'var(--color-bg)';

function Faisca({ x, y, r = 6 }: { x: number; y: number; r?: number }) {
  const d = `M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`;
  return <path d={d} style={{ fill: P }} />;
}

function Rosto({ e }: { e: Expressao }) {
  const traco = { stroke: P, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' };
  switch (e) {
    case 'neutro':
      return (
        <g>
          <circle cx="48" cy="76" r="5" style={{ fill: P }} />
          <circle cx="72" cy="76" r="5" style={{ fill: P }} />
          <path d="M53 92 H67" style={traco} />
        </g>
      );
    case 'animado':
      return (
        <g>
          <circle cx="48" cy="74" r="7" style={{ fill: P }} />
          <circle cx="72" cy="74" r="7" style={{ fill: P }} />
          <circle cx="50" cy="72" r="2.2" style={{ fill: B }} />
          <circle cx="74" cy="72" r="2.2" style={{ fill: B }} />
          <path d="M50 88 Q60 98 70 88" style={traco} />
        </g>
      );
    case 'cansado':
      return (
        <g>
          <path d="M42 77 H54" style={traco} />
          <path d="M66 77 H78" style={traco} />
          <path d="M42 70 L54 73" style={{ ...traco, strokeWidth: 3 }} />
          <path d="M78 70 L66 73" style={{ ...traco, strokeWidth: 3 }} />
          <path d="M52 94 Q56 90 60 94 Q64 98 68 94" style={{ ...traco, strokeWidth: 3 }} />
          <path d="M86 60 Q90 67 86 70 Q82 67 86 60 Z" style={{ fill: P }} />
        </g>
      );
    case 'comemorando':
      return (
        <g>
          <path d="M42 78 L48 71 L54 78" style={traco} />
          <path d="M66 78 L72 71 L78 78" style={traco} />
          <path d="M48 86 H72 Q72 100 60 100 Q48 100 48 86 Z" style={{ fill: P }} />
        </g>
      );
  }
}

interface Props {
  expressao?: Expressao;
  tamanho?: number;
  titulo?: string;
}

export function Bigorna({ expressao = 'neutro', tamanho = 120, titulo }: Props) {
  const comemora = expressao === 'comemorando';
  return (
    <svg
      viewBox="0 0 120 120"
      width={tamanho}
      height={tamanho}
      role={titulo ? 'img' : undefined}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
    >
      {comemora && (
        <g>
          <Faisca x={16} y={30} r={7} />
          <Faisca x={104} y={24} r={8} />
          <Faisca x={108} y={70} r={5} />
          <Faisca x={12} y={78} r={5} />
        </g>
      )}
      {/* alça */}
      <path
        d="M34 60 V42 Q34 28 48 28 H72 Q86 28 86 42 V60"
        style={{ fill: 'none', stroke: P, strokeWidth: 9, strokeLinejoin: 'round' }}
      />
      {/* corpo com base reta */}
      <path
        d="M40 106 A36 36 0 1 1 80 106 Z"
        style={{ fill: S, stroke: P, strokeWidth: 4, strokeLinejoin: 'round' }}
      />
      <path d="M36 112 H84" style={{ stroke: P, strokeWidth: 4, strokeLinecap: 'round' }} />
      <Rosto e={expressao} />
    </svg>
  );
}
