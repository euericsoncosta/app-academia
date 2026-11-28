/** Estatísticas da tela de Progresso. Tudo derivado do histórico, sem estado paralelo. */
import { inicioDaSemana, somarDias } from './datas';
import type { Sessao, SerieRegistrada } from './tipos';

export interface PontoSemana {
  /** Segunda-feira 00:00 da semana. */
  semana: number;
  valor: number;
}

/** Inícios das últimas `n` semanas (a atual é a última), em ordem cronológica. */
export function ultimasSemanas(agora: number, n = 8): number[] {
  const atual = inicioDaSemana(agora);
  return Array.from({ length: n }, (_, i) => inicioDaSemana(somarDias(atual, -7 * (n - 1 - i))));
}

function agruparPorSemana(
  sessoes: Sessao[],
  agora: number,
  n: number,
  valor: (s: Sessao) => number,
): PontoSemana[] {
  const semanas = ultimasSemanas(agora, n);
  const mapa = new Map(semanas.map((s) => [s, 0]));
  for (const s of sessoes) {
    const k = inicioDaSemana(s.inicio);
    if (mapa.has(k)) mapa.set(k, mapa.get(k)! + valor(s));
  }
  return semanas.map((semana) => ({ semana, valor: Math.round(mapa.get(semana)! * 10) / 10 }));
}

export function minutosPorSemana(sessoes: Sessao[], agora: number, n = 8): PontoSemana[] {
  return agruparPorSemana(sessoes, agora, n, (s) => s.duracaoSeg / 60).map((p) => ({
    ...p,
    valor: Math.round(p.valor),
  }));
}

export function volumePorSemana(
  sessoes: Sessao[],
  series: SerieRegistrada[],
  agora: number,
  n = 8,
): PontoSemana[] {
  const porSessao = new Map<string, number>();
  for (const x of series)
    porSessao.set(x.sessaoId, (porSessao.get(x.sessaoId) ?? 0) + x.reps * x.cargaKg);
  return agruparPorSemana(sessoes, agora, n, (s) => porSessao.get(s.id) ?? 0);
}

/** Grade do mês (segunda a domingo): semanas com o dia do mês ou null nas bordas. */
export function calendarioMes(ano: number, mes: number): (number | null)[][] {
  const primeiro = new Date(ano, mes, 1);
  const dias = new Date(ano, mes + 1, 0).getDate();
  const offset = (primeiro.getDay() + 6) % 7;
  const celulas: (number | null)[] = [
    ...Array(offset).fill(null),
    ...Array.from({ length: dias }, (_, i) => i + 1),
  ];
  while (celulas.length % 7) celulas.push(null);
  const semanas: (number | null)[][] = [];
  for (let i = 0; i < celulas.length; i += 7) semanas.push(celulas.slice(i, i + 7));
  return semanas;
}

/** Dias do mês (1..31) com pelo menos um treino. */
export function diasTreinados(sessoes: Sessao[], ano: number, mes: number): Set<number> {
  const dias = new Set<number>();
  for (const s of sessoes) {
    const d = new Date(s.inicio);
    if (d.getFullYear() === ano && d.getMonth() === mes) dias.add(d.getDate());
  }
  return dias;
}

/** Mês anterior/seguinte com virada de ano. */
export function somarMeses(ano: number, mes: number, delta: number): { ano: number; mes: number } {
  const total = ano * 12 + mes + delta;
  return { ano: Math.floor(total / 12), mes: ((total % 12) + 12) % 12 };
}

export interface PontoEvolucao {
  sessaoId: string;
  inicio: number;
  /** Maior carga em que o mínimo da faixa foi atingido (null se nenhuma série atingiu). */
  cargaTrabalho: number | null;
  volume: number;
}

/** Evolução de UM exercício, sessão a sessão, em ordem cronológica. */
export function evolucaoExercicio(
  exercicioId: string,
  sessoes: Sessao[],
  series: SerieRegistrada[],
  minimoReps: number,
): PontoEvolucao[] {
  const doEx = series.filter((s) => s.exercicioId === exercicioId);
  return sessoes
    .filter((s) => doEx.some((x) => x.sessaoId === s.id))
    .sort((a, b) => a.inicio - b.inicio)
    .map((s) => {
      const ss = doEx.filter((x) => x.sessaoId === s.id);
      const validas = ss.filter((x) => x.reps >= minimoReps).map((x) => x.cargaKg);
      return {
        sessaoId: s.id,
        inicio: s.inicio,
        cargaTrabalho: validas.length ? Math.max(...validas) : null,
        volume: Math.round(ss.reduce((a, x) => a + x.reps * x.cargaKg, 0) * 10) / 10,
      };
    });
}

/** Exercícios com histórico, do mais registrado ao menos. */
export function exerciciosComHistorico(series: SerieRegistrada[]): string[] {
  const sessoesPorEx = new Map<string, Set<string>>();
  for (const s of series) {
    if (!sessoesPorEx.has(s.exercicioId)) sessoesPorEx.set(s.exercicioId, new Set());
    sessoesPorEx.get(s.exercicioId)!.add(s.sessaoId);
  }
  return [...sessoesPorEx.entries()]
    .sort((a, b) => b[1].size - a[1].size || a[0].localeCompare(b[0]))
    .map(([id]) => id);
}
