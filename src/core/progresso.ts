import { inicioDaSemana, indiceDiaSemana, somarDias } from './datas';
import type { Sessao } from './tipos';

export interface ResumoSemana {
  /** seg..dom: true se houve treino concluído no dia. */
  dias: boolean[];
  treinos: number;
  minutos: number;
  /** Duração total da semana em segundos (para exibir "<1" em vez de 0). */
  segundos: number;
}

export function resumoSemana(sessoes: Sessao[], agora: number): ResumoSemana {
  const ini = inicioDaSemana(agora);
  const fim = somarDias(ini, 7);
  const daSemana = sessoes.filter((s) => s.inicio >= ini && s.inicio < fim);
  const dias = Array.from({ length: 7 }, () => false);
  for (const s of daSemana) dias[indiceDiaSemana(s.inicio)] = true;
  const segundos = daSemana.reduce((a, s) => a + s.duracaoSeg, 0);
  return { dias, treinos: daSemana.length, minutos: Math.round(segundos / 60), segundos };
}

/**
 * Sequência = semanas consecutivas em que a meta semanal foi batida.
 * A semana atual conta se a meta já foi batida; se ainda não, não quebra a sequência.
 */
export function sequenciaSemanas(sessoes: Sessao[], metaSemanal: number, agora: number): number {
  const contagem = new Map<number, number>();
  for (const s of sessoes) {
    const k = inicioDaSemana(s.inicio);
    contagem.set(k, (contagem.get(k) ?? 0) + 1);
  }
  let semana = inicioDaSemana(agora);
  let total = 0;
  if ((contagem.get(semana) ?? 0) >= metaSemanal) total++;
  semana = inicioDaSemana(somarDias(semana, -1));
  while ((contagem.get(semana) ?? 0) >= metaSemanal) {
    total++;
    semana = inicioDaSemana(somarDias(semana, -1));
  }
  return total;
}
