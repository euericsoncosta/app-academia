/**
 * Sugestão de progressão de carga, por exercício (nunca mistura exercícios diferentes).
 *
 * - SUBIR: nas 2 últimas sessões, TODAS as séries atingiram o topo da faixa de reps, com a
 *   mesma carga nas duas sessões → carga + incremento do equipamento.
 * - MANTER: nas 2 últimas sessões, nenhuma série atingiu o mínimo da faixa.
 * - REDUZIR: nas 3 últimas sessões, nenhuma série atingiu o mínimo → ~10% a menos,
 *   arredondado ao incremento (sempre pelo menos um incremento abaixo).
 * - Sem sugestão: primeira sessão, exercício por tempo, peso corporal ou carga zero.
 */
import type { CategoriaCarga, Exercicio, Incrementos, ItemTreino, SerieRegistrada } from './tipos';

export type TipoSugestao = 'subir' | 'manter' | 'reduzir';

export interface SugestaoCarga {
  tipo: TipoSugestao;
  /** Carga sugerida para as séries de hoje. */
  cargaKg: number;
  /** Carga de referência das últimas sessões. */
  cargaAnteriorKg: number;
  motivo: string;
}

/** Séries de UMA sessão para o exercício, com o início da sessão (para ordenar). */
export interface SessaoDoExercicio {
  inicio: number;
  series: SerieRegistrada[];
}

/** Categoria de carga pelo equipamento exigido. Peso corporal: sem progressão de carga. */
export function categoriaCarga(ex: Pick<Exercicio, 'requer'>): CategoriaCarga | null {
  const r = ex.requer;
  if (r.includes('maquinas') || r.includes('polia')) return 'maquina';
  if (r[0] === 'halteres') return 'halteres';
  if (r.includes('barra')) return 'barra';
  if (r.includes('halteres')) return 'halteres';
  return null;
}

export function faixaReps(item: Pick<ItemTreino, 'reps'>): [number, number] | null {
  if (Array.isArray(item.reps)) return [item.reps[0], item.reps[1]];
  if (typeof item.reps === 'number') return [item.reps, item.reps];
  return null;
}

const cargaDaSessao = (s: SessaoDoExercicio) => Math.max(...s.series.map((x) => x.cargaKg));

const arred = (x: number) => Math.round(x * 100) / 100;

/** ~10% a menos, no múltiplo do incremento mais próximo, e pelo menos um incremento abaixo. */
export function reduzirDezPorCento(carga: number, incremento: number): number {
  const alvo = Math.round((carga * 0.9) / incremento) * incremento;
  const reduzida = Math.min(alvo, carga - incremento);
  return Math.max(0, arred(reduzida));
}

export function sugerirCarga(
  item: Pick<ItemTreino, 'reps' | 'tempoSeg' | 'aquecimento' | 'exercicioId'>,
  ex: Pick<Exercicio, 'id' | 'requer'>,
  historico: SessaoDoExercicio[],
  incrementos: Incrementos,
): SugestaoCarga | null {
  if (item.aquecimento || item.tempoSeg !== undefined) return null;
  const faixa = faixaReps(item);
  const categoria = categoriaCarga(ex);
  if (!faixa || !categoria) return null;
  const [min, topo] = faixa;
  const inc = incrementos[categoria];

  // Só séries DESTE exercício; sessões sem séries dele não contam.
  const sessoes = historico
    .map((s) => ({ ...s, series: s.series.filter((x) => x.exercicioId === ex.id) }))
    .filter((s) => s.series.length > 0)
    .sort((a, b) => b.inicio - a.inicio);
  if (sessoes.length < 2) return null;

  const [s1, s2, s3] = sessoes;
  const c1 = cargaDaSessao(s1!);
  if (c1 <= 0) return null;

  // Histórico estável: cada série é comparada com a faixa GRAVADA nela (a vigente quando foi feita).
  const topoDe = (x: SerieRegistrada) => x.repsMax ?? topo;
  const minDe = (x: SerieRegistrada) => x.repsMin ?? min;
  const todasNoTopo = (s: SessaoDoExercicio) => s.series.every((x) => x.reps >= topoDe(x));
  const mesmaCarga = (s: SessaoDoExercicio, c: number) => s.series.every((x) => x.cargaKg === c);
  if (todasNoTopo(s1!) && todasNoTopo(s2!) && mesmaCarga(s1!, c1) && mesmaCarga(s2!, c1)) {
    return {
      tipo: 'subir',
      cargaKg: arred(c1 + inc),
      cargaAnteriorKg: c1,
      motivo: `Você completou o topo da faixa (${topoDe(s1!.series[0]!)} repetições) em todas as séries nos 2 últimos treinos com ${c1} kg.`,
    };
  }

  const nenhumaNoMinimo = (s: SessaoDoExercicio) => s.series.every((x) => x.reps < minDe(x));
  if (nenhumaNoMinimo(s1!) && nenhumaNoMinimo(s2!)) {
    if (s3 && nenhumaNoMinimo(s3)) {
      return {
        tipo: 'reduzir',
        cargaKg: reduzirDezPorCento(c1, inc),
        cargaAnteriorKg: c1,
        motivo: `Nos 3 últimos treinos nenhuma série chegou a ${minDe(s1!.series[0]!)} repetições. Vale reduzir um pouco e caprichar na técnica.`,
      };
    }
    return {
      tipo: 'manter',
      cargaKg: c1,
      cargaAnteriorKg: c1,
      motivo: `Nos 2 últimos treinos nenhuma série chegou a ${minDe(s1!.series[0]!)} repetições. Mantenha a carga e foque em completar a faixa.`,
    };
  }
  return null;
}
