import type { AnimacaoExercicio } from '../../core/animacao';
import legPress from './leg-press-45.json';
import supino from './supino-maquina.json';
import puxada from './puxada-frontal.json';

/** Animações disponíveis, por id de exercício. Os demais usam a ilustração por grupo. */
export const animacoes: Record<string, AnimacaoExercicio> = Object.fromEntries(
  ([legPress, supino, puxada] as unknown as AnimacaoExercicio[]).map((a) => [a.id, a]),
);

export function animacaoDe(exercicioId: string): AnimacaoExercicio | undefined {
  return animacoes[exercicioId];
}
