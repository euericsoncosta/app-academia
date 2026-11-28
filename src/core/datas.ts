/** Utilitários de data em horário local. Semana começa na segunda. */
const DIA_MS = 86_400_000;

export function inicioDoDia(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Segunda-feira 00:00 da semana de `ts`. */
export function inicioDaSemana(ts: number): number {
  const d = new Date(inicioDoDia(ts));
  const diaSemana = (d.getDay() + 6) % 7; // seg=0 ... dom=6
  d.setDate(d.getDate() - diaSemana);
  return d.getTime();
}

/** Índice 0..6 (seg..dom). */
export function indiceDiaSemana(ts: number): number {
  return (new Date(ts).getDay() + 6) % 7;
}

export function somarDias(ts: number, dias: number): number {
  const d = new Date(ts);
  d.setDate(d.getDate() + dias);
  return d.getTime();
}

export function mesmoDia(a: number, b: number): boolean {
  return inicioDoDia(a) === inicioDoDia(b);
}

export { DIA_MS };
