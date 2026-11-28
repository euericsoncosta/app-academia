/**
 * Ciclo de variação: a cada 6 semanas concluídas na mesma divisão, o app oferece trocar os
 * acessórios ("Nova variação"). Semana concluída = semana (seg–dom) já terminada, com pelo menos
 * um treino desta divisão desde o início do ciclo. Semanas paradas não contam.
 */
import { inicioDaSemana, somarDias } from './datas';
import type { Sessao } from './tipos';

export const SEMANAS_POR_CICLO = 6;

export function semanasConcluidasNoCiclo(
  sessoes: readonly Sessao[],
  programaId: string,
  desde: number | null,
  agora: number,
): number {
  const semanas = new Set<number>();
  for (const s of sessoes) {
    if (s.programaId !== programaId || (desde !== null && s.inicio < desde)) continue;
    const semana = inicioDaSemana(s.inicio);
    if (somarDias(semana, 7) <= agora) semanas.add(semana);
  }
  return semanas.size;
}

export function deveOferecerVariacao(
  sessoes: readonly Sessao[],
  programaId: string,
  desde: number | null,
  agora: number,
): boolean {
  return semanasConcluidasNoCiclo(sessoes, programaId, desde, agora) >= SEMANAS_POR_CICLO;
}

/** Aceitar "Nova variação": troca os acessórios e começa um novo ciclo de 6 semanas. */
export function novaVariacao(config: { variacao: number }, agora: number) {
  return { variacao: config.variacao + 1, cicloDesde: agora };
}

/** "Manter os exercícios": mesma variação, e a oferta volta só daqui a 6 semanas. */
export function manterVariacao(agora: number) {
  return { cicloDesde: agora };
}
