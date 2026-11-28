import type { Exercicio, Nivel, Programa } from '../core/tipos';
import exerciciosJson from './exercicios.json';
import programasJson from './programas.json';

export const exercicios = exerciciosJson as Exercicio[];
export const programas = programasJson as Programa[];

const porId = new Map(exercicios.map((e) => [e.id, e]));

export function exercicio(id: string): Exercicio | undefined {
  return porId.get(id);
}

/** Programa do nível; na Fase 1 só existe o Iniciante, usado como fallback. */
export function programaDoNivel(nivel: Nivel): Programa {
  const p = programas.find((x) => x.nivel === nivel) ?? programas[0];
  if (!p) throw new Error('Nenhum programa cadastrado.');
  return p;
}
