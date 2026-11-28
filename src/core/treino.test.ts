import { describe, expect, it } from 'vitest';
import {
  duracaoEstimadaSeg,
  formatarReps,
  indiceTreinoDoDia,
  preenchimento,
  ultimasSeriesDoExercicio,
  volumeTotalKg,
} from './treino';
import type { Programa, Sessao, SerieRegistrada } from './tipos';
import { exercicios, modelos } from '../data';

const prog: Programa = {
  id: 'p',
  nome: 'P',
  nivel: 'iniciante',
  diasPorSemana: 3,
  dias: [
    {
      titulo: 'A',
      foco: '',
      chamada: '',
      itens: [{ exercicioId: 'x', series: 3, reps: [10, 12], descansoSeg: 60 }],
    },
    { titulo: 'B', foco: '', chamada: '', itens: [] },
    { titulo: 'C', foco: '', chamada: '', itens: [] },
  ],
};
const sessao = (id: string, dia: number, inicio: number): Sessao => ({
  id,
  programaId: 'p',
  dia,
  inicio,
  fim: inicio + 1,
  duracaoSeg: 3000,
});

describe('treino do dia', () => {
  it('começa no A e segue a rotação', () => {
    expect(indiceTreinoDoDia(prog, [])).toBe(0);
    expect(indiceTreinoDoDia(prog, [sessao('1', 0, 1)])).toBe(1);
    expect(indiceTreinoDoDia(prog, [sessao('1', 0, 1), sessao('2', 2, 5), sessao('3', 1, 3)])).toBe(
      0,
    );
  });
});

describe('cálculos', () => {
  it('formata reps', () => {
    expect(formatarReps({ exercicioId: 'x', series: 3, reps: [10, 12], descansoSeg: 0 })).toBe(
      '10-12',
    );
    expect(formatarReps({ exercicioId: 'x', series: 3, tempoSeg: 30, descansoSeg: 0 })).toBe('30s');
  });
  it('volume = soma de reps × carga', () => {
    const s: SerieRegistrada[] = [
      { sessaoId: 's', exercicioId: 'x', numero: 1, reps: 10, cargaKg: 20 },
      { sessaoId: 's', exercicioId: 'x', numero: 2, reps: 8, cargaKg: 22.5 },
    ];
    expect(volumeTotalKg(s)).toBe(380);
  });
  it('duração estimada', () => {
    // 3 séries × 30s + 2 descansos × 60s = 210
    expect(duracaoEstimadaSeg(prog.dias[0]!)).toBe(210);
    expect(duracaoEstimadaSeg(prog.dias[0]!, 30)).toBe(270);
  });
});

describe('pré-preenchimento', () => {
  const item = { exercicioId: 'x', series: 3, reps: [10, 12] as [number, number], descansoSeg: 60 };
  const series: SerieRegistrada[] = [
    { sessaoId: 'velha', exercicioId: 'x', numero: 1, reps: 10, cargaKg: 10 },
    { sessaoId: 'nova', exercicioId: 'x', numero: 1, reps: 12, cargaKg: 15 },
    { sessaoId: 'nova', exercicioId: 'x', numero: 2, reps: 11, cargaKg: 17.5 },
  ];
  const sessoes = [sessao('velha', 0, 100), sessao('nova', 0, 200)];

  it('usa a sessão mais recente com o exercício', () => {
    const ult = ultimasSeriesDoExercicio('x', sessoes, series);
    expect(ult.every((s) => s.sessaoId === 'nova')).toBe(true);
    expect(preenchimento(item, 2, ult)).toEqual({ reps: 11, cargaKg: 17.5 });
    expect(preenchimento(item, 3, ult)).toEqual({ reps: 11, cargaKg: 17.5 });
  });
  it('sem a série exata, usa a série anterior de hoje', () => {
    const ult = [{ sessaoId: 'nova', exercicioId: 'x', numero: 1, reps: 12, cargaKg: 15 }];
    const hoje = [{ sessaoId: 'hoje', exercicioId: 'x', numero: 2, reps: 10, cargaKg: 20 }];
    expect(preenchimento(item, 3, ult, hoje)).toEqual({ reps: 10, cargaKg: 20 });
    expect(preenchimento(item, 2, [], hoje)).toEqual({ reps: 10, cargaKg: 20 });
  });
  it('sem histórico: mínimo da faixa e 0 kg', () => {
    expect(preenchimento(item, 1, [])).toEqual({ reps: 10, cargaKg: 0 });
  });
});

describe('dados JSON', () => {
  it('todo exercício referenciado nas divisões existe e ids são únicos', () => {
    const ids = new Set(exercicios.map((e) => e.id));
    expect(ids.size).toBe(exercicios.length);
    for (const nivel of Object.values(modelos))
      for (const modelo of Object.values(nivel))
        for (const d of modelo.dias)
          for (const i of d.itens) expect(ids.has(i.exercicioId)).toBe(true);
  });
  it('Iniciante ABC: 3 dias × 5 exercícios, 3 séries, 10-12, 60-90s (inalterado)', () => {
    const p = modelos.iniciante.abc;
    expect(p.dias).toHaveLength(3);
    for (const d of p.dias) {
      expect(d.itens).toHaveLength(5);
      for (const i of d.itens) {
        expect(i.series).toBe(3);
        expect(i.reps).toEqual([10, 12]);
        expect(i.descansoSeg).toBeGreaterThanOrEqual(60);
        expect(i.descansoSeg).toBeLessThanOrEqual(90);
      }
    }
  });
});
