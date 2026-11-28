import type { DiaPrograma, ItemTreino, Programa, Sessao, SerieRegistrada } from './tipos';

/**
 * Próximo dia da rotação (A → B → C → A...) com base na última sessão do programa.
 * `desde`: início da divisão atual. Ao escolher outra divisão, a rotação recomeça no 1º treino,
 * mesmo que o usuário volte a uma divisão que já usou antes.
 */
export function indiceTreinoDoDia(
  programa: Programa,
  sessoes: Sessao[],
  desde: number | null = null,
): number {
  const doPrograma = sessoes
    .filter((s) => s.programaId === programa.id && (desde === null || s.inicio >= desde))
    .sort((a, b) => b.inicio - a.inicio);
  const ultima = doPrograma[0];
  if (!ultima || programa.dias.length === 0) return 0;
  return (ultima.dia + 1) % programa.dias.length;
}

export function formatarReps(item: ItemTreino): string {
  if (item.tempoSeg !== undefined) return `${item.tempoSeg}s`;
  if (Array.isArray(item.reps)) return `${item.reps[0]}-${item.reps[1]}`;
  return item.reps !== undefined ? String(item.reps) : '-';
}

/** Repetições sugeridas quando não há histórico: o mínimo da faixa. */
export function repsAlvo(item: ItemTreino): number {
  if (item.tempoSeg !== undefined) return item.tempoSeg;
  if (Array.isArray(item.reps)) return item.reps[0];
  return item.reps ?? 10;
}

const SEG_POR_REP = 3;
const TRANSICAO_SEG = 60;

/** Duração estimada em segundos: execução + descansos entre séries + troca de aparelho. */
export function duracaoEstimadaSeg(dia: DiaPrograma, ajusteDescanso = 0): number {
  let total = 0;
  dia.itens.forEach((item, i) => {
    const execucao = item.tempoSeg ?? repsAlvo(item) * SEG_POR_REP;
    const descanso = Math.max(0, item.descansoSeg + ajusteDescanso);
    total += item.series * execucao + (item.series - 1) * descanso;
    if (i < dia.itens.length - 1) total += TRANSICAO_SEG;
  });
  return total;
}

export function volumeTotalKg(series: SerieRegistrada[]): number {
  return series.reduce((acc, s) => acc + s.reps * s.cargaKg, 0);
}

export interface PreenchimentoSerie {
  reps: number;
  cargaKg: number;
}

/**
 * Valores pré-preenchidos para a série `numero`:
 * 1) mesma série na última sessão em que o exercício foi feito;
 * 2) senão, a última série já feita hoje deste exercício;
 * 3) senão, a última série disponível da sessão anterior;
 * 4) senão, o mínimo da faixa de reps e 0 kg.
 */
export function preenchimento(
  item: ItemTreino,
  numero: number,
  anteriores: SerieRegistrada[],
  hoje: SerieRegistrada[] = [],
): PreenchimentoSerie {
  const ordenadas = [...anteriores].sort((a, b) => a.numero - b.numero);
  const deHoje = hoje.filter((s) => s.exercicioId === item.exercicioId);
  const escolha =
    ordenadas.find((s) => s.numero === numero) ??
    deHoje[deHoje.length - 1] ??
    ordenadas[ordenadas.length - 1];
  if (!escolha) return { reps: repsAlvo(item), cargaKg: 0 };
  return { reps: escolha.reps, cargaKg: escolha.cargaKg };
}

/** Séries da sessão mais recente que contém o exercício. */
export function ultimasSeriesDoExercicio(
  exercicioId: string,
  sessoes: Sessao[],
  series: SerieRegistrada[],
): SerieRegistrada[] {
  const ordenadas = [...sessoes].sort((a, b) => b.inicio - a.inicio);
  for (const s of ordenadas) {
    const doEx = series.filter((r) => r.sessaoId === s.id && r.exercicioId === exercicioId);
    if (doEx.length > 0) return doEx;
  }
  return [];
}
