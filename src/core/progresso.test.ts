import { describe, expect, it } from 'vitest';
import { resumoSemana, sequenciaSemanas } from './progresso';
import { inicioDaSemana, somarDias } from './datas';
import type { Sessao } from './tipos';

// quarta-feira, 12h local
const QUARTA = new Date(2026, 10, 25, 12, 0, 0).getTime();
const s = (inicio: number, duracaoSeg = 3600): Sessao => ({
  id: String(inicio),
  programaId: 'p',
  dia: 0,
  inicio,
  fim: inicio + duracaoSeg * 1000,
  duracaoSeg,
});

describe('semana', () => {
  it('segunda é o início da semana', () => {
    expect(new Date(inicioDaSemana(QUARTA)).getDay()).toBe(1);
    const dom = new Date(2026, 10, 29, 20).getTime();
    expect(inicioDaSemana(dom)).toBe(inicioDaSemana(QUARTA));
  });
  it('marca dias treinados e soma minutos', () => {
    const seg = somarDias(inicioDaSemana(QUARTA), 0) + 3600_000;
    const r = resumoSemana([s(seg, 1800), s(QUARTA, 2700), s(somarDias(seg, -3))], QUARTA);
    expect(r.dias).toEqual([true, false, true, false, false, false, false]);
    expect(r.treinos).toBe(2);
    expect(r.minutos).toBe(75);
    expect(r.segundos).toBe(75 * 60);
  });
});

describe('sequência', () => {
  const semanaAtras = (n: number, dia = 0) =>
    somarDias(inicioDaSemana(QUARTA), -7 * n + dia) + 3600_000;
  it('conta semanas consecutivas com a meta batida', () => {
    const sessoes = [0, 1, 2].flatMap((d) => [s(semanaAtras(1, d)), s(semanaAtras(2, d))]);
    expect(sequenciaSemanas(sessoes, 3, QUARTA)).toBe(2);
  });
  it('semana atual incompleta não quebra; buraco quebra', () => {
    const sessoes = [0, 1, 2].flatMap((d) => [s(semanaAtras(1, d)), s(semanaAtras(3, d))]);
    expect(sequenciaSemanas([...sessoes, s(QUARTA)], 3, QUARTA)).toBe(1);
  });
  it('semana atual completa conta', () => {
    const atual = [0, 1, 2].map((d) => s(semanaAtras(0, d)));
    expect(sequenciaSemanas(atual, 3, QUARTA)).toBe(1);
  });
});
