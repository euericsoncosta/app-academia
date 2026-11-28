/**
 * Faixa de repetições gravada em cada série (histórico estável).
 * Migração do schema 1 → 2: séries sem faixa recebem, UMA ÚNICA VEZ, a faixa da divisão vigente
 * no momento da migração e ficam marcadas como `faixaInferida`. Séries que já têm faixa nunca
 * são alteradas, então rodar a migração de novo não muda nada.
 */
import type { ItemTreino, SerieRegistrada } from './tipos';

export type Faixa = [number, number];

export function faixaDoItem(item: Pick<ItemTreino, 'reps' | 'tempoSeg'>): Faixa | null {
  if (item.tempoSeg !== undefined) return null;
  if (Array.isArray(item.reps)) return [item.reps[0], item.reps[1]];
  if (typeof item.reps === 'number') return [item.reps, item.reps];
  return null;
}

export function temFaixa(s: SerieRegistrada): boolean {
  return typeof s.repsMin === 'number' && typeof s.repsMax === 'number';
}

/** Completa a faixa das séries antigas. `inferir` devolve a faixa vigente do exercício (ou null). */
export function preencherFaixas(
  series: SerieRegistrada[],
  inferir: (exercicioId: string) => Faixa | null,
): SerieRegistrada[] {
  return series.map((s) => {
    if (temFaixa(s)) return s;
    const f = inferir(s.exercicioId) ?? [s.reps, s.reps];
    return { ...s, repsMin: f[0], repsMax: f[1], faixaInferida: true };
  });
}
