/** Segmento afunilado com pontas arredondadas, ao longo do eixo x (0 → comprimento). */
export function capsula(comp: number, r0: number, r1: number): string {
  return `M0,${-r0} L${comp},${-r1} A${r1},${r1} 0 0 1 ${comp},${r1} L0,${r0} A${r0},${r0} 0 0 1 0,${-r0} Z`;
}

export const COR = {
  pele: 'var(--color-pele)',
  camiseta: 'var(--color-surface-alt)',
  short: 'var(--color-bg)',
  cabelo: 'var(--color-bg)',
  destaque: 'var(--color-primary)',
  estrutura: 'var(--color-text-muted)',
  estofado: 'var(--color-border)',
  piso: 'var(--color-border)',
  fundo: 'var(--color-surface)',
} as const;
