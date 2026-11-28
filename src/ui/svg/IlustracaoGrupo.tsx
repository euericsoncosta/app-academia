import type { GrupoMuscular } from '../../core';

/**
 * Line-art genérico por grupo muscular (Fase 1): figura humana com o músculo em primary.
 * Grupos posteriores usam a vista de costas (linha da coluna).
 */
const COSTAS: GrupoMuscular[] = ['costas', 'triceps', 'posterior', 'gluteos', 'panturrilha'];

const DESTAQUES: Record<GrupoMuscular, React.ReactNode> = {
  peito: (
    <>
      <path d="M36 36 Q43 34 49 37 V48 Q42 51 36 46 Z" />
      <path d="M64 36 Q57 34 51 37 V48 Q58 51 64 46 Z" />
    </>
  ),
  ombros: (
    <>
      <circle cx="31" cy="36" r="5.5" />
      <circle cx="69" cy="36" r="5.5" />
    </>
  ),
  biceps: (
    <>
      <ellipse cx="26.5" cy="50" rx="3.6" ry="8" transform="rotate(14 26.5 50)" />
      <ellipse cx="73.5" cy="50" rx="3.6" ry="8" transform="rotate(-14 73.5 50)" />
    </>
  ),
  triceps: (
    <>
      <ellipse cx="25" cy="49" rx="3.6" ry="8.5" transform="rotate(14 25 49)" />
      <ellipse cx="75" cy="49" rx="3.6" ry="8.5" transform="rotate(-14 75 49)" />
    </>
  ),
  costas: (
    <>
      <path d="M36 38 L48 44 L47 64 L39 58 Z" />
      <path d="M64 38 L52 44 L53 64 L61 58 Z" />
    </>
  ),
  abdomen: <rect x="43" y="50" width="14" height="24" rx="4" />,
  quadriceps: (
    <>
      <ellipse cx="41" cy="96" rx="5" ry="12" transform="rotate(4 41 96)" />
      <ellipse cx="59" cy="96" rx="5" ry="12" transform="rotate(-4 59 96)" />
    </>
  ),
  posterior: (
    <>
      <ellipse cx="41" cy="98" rx="4.5" ry="11" transform="rotate(4 41 98)" />
      <ellipse cx="59" cy="98" rx="4.5" ry="11" transform="rotate(-4 59 98)" />
    </>
  ),
  gluteos: (
    <>
      <circle cx="44" cy="80" r="6.5" />
      <circle cx="56" cy="80" r="6.5" />
    </>
  ),
  panturrilha: (
    <>
      <ellipse cx="38.5" cy="120" rx="3.6" ry="8" />
      <ellipse cx="61.5" cy="120" rx="3.6" ry="8" />
    </>
  ),
};

interface Props {
  grupo: GrupoMuscular;
  tamanho?: number;
}

export function IlustracaoGrupo({ grupo, tamanho = 96 }: Props) {
  const linha = {
    fill: 'none',
    stroke: 'var(--color-text)',
    strokeWidth: 2.5,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  return (
    <svg viewBox="0 0 100 140" width={tamanho} height={(tamanho * 140) / 100} aria-hidden="true">
      <g style={{ fill: 'var(--color-primary)' }}>{DESTAQUES[grupo]}</g>
      <g style={linha}>
        <circle cx="50" cy="16" r="9" />
        <path d="M46 25 V30 M54 25 V30" />
        {/* tronco */}
        <path d="M30 34 Q50 28 70 34 L64 60 L62 80 H38 L36 60 Z" />
        {/* braços */}
        <path d="M30 34 L23 60 L20 86" />
        <path d="M70 34 L77 60 L80 86" />
        {/* pernas */}
        <path d="M38 80 L36 108 L37 134 M62 80 L64 108 L63 134" />
        <path d="M50 84 L48 108" />
        <path d="M50 84 L52 108" />
        {COSTAS.includes(grupo) && <path d="M50 32 V76" style={{ strokeDasharray: '3 4' }} />}
      </g>
    </svg>
  );
}
