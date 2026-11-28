import { describe, expect, it } from 'vitest';
import { iniciarPlayer, reduzirPlayer, segundosRestantes, duracaoSeg, totalSeries } from './player';
import type { ItemTreino } from './tipos';

const itens: ItemTreino[] = [
  { exercicioId: 'a', series: 2, reps: [10, 12], descansoSeg: 60 },
  { exercicioId: 'b', series: 1, reps: 10, descansoSeg: 90 },
];
const T0 = 1_700_000_000_000;
const novo = () => iniciarPlayer({ sessaoId: 's1', programaId: 'p', dia: 0, itens, agora: T0 });

describe('player', () => {
  it('começa no primeiro exercício, série 1', () => {
    const e = novo();
    expect(e.fase).toBe('exercicio');
    expect([e.exIdx, e.serie]).toEqual([0, 1]);
    expect(totalSeries(e)).toBe(3);
  });

  it('concluir série registra e entra em descanso com término por timestamp', () => {
    const e = reduzirPlayer(novo(), { tipo: 'CONCLUIR_SERIE', reps: 12, cargaKg: 20, agora: T0 });
    expect(e.fase).toBe('descanso');
    expect(e.descansoFim).toBe(T0 + 60_000);
    expect(e.registradas).toHaveLength(1);
    expect([e.exIdx, e.serie]).toEqual([0, 2]);
  });

  it('tempo restante é derivado do relógio: correto após 2 min minimizado', () => {
    let e = reduzirPlayer(novo(), { tipo: 'CONCLUIR_SERIE', reps: 12, cargaKg: 20, agora: T0 });
    expect(segundosRestantes(e, T0 + 15_500)).toBe(45);
    expect(segundosRestantes(e, T0 + 120_000)).toBe(0);
    e = reduzirPlayer(e, { tipo: 'TICK', agora: T0 + 120_000 });
    expect(e.fase).toBe('exercicio');
  });

  it('+15s e pular descanso', () => {
    let e = reduzirPlayer(novo(), { tipo: 'CONCLUIR_SERIE', reps: 10, cargaKg: 20, agora: T0 });
    e = reduzirPlayer(e, { tipo: 'ADICIONAR_TEMPO', seg: 15 });
    expect(segundosRestantes(e, T0)).toBe(75);
    expect(e.descansoTotalSeg).toBe(75);
    e = reduzirPlayer(e, { tipo: 'PULAR_DESCANSO' });
    expect(e.fase).toBe('exercicio');
  });

  it('ajuste de descanso é aplicado', () => {
    const e0 = iniciarPlayer({
      sessaoId: 's',
      programaId: 'p',
      dia: 0,
      itens,
      agora: T0,
      ajusteDescanso: -30,
    });
    const e = reduzirPlayer(e0, { tipo: 'CONCLUIR_SERIE', reps: 10, cargaKg: 0, agora: T0 });
    expect(e.descansoFim).toBe(T0 + 30_000);
  });

  it('última série finaliza sem descanso', () => {
    let e = novo();
    let t = T0;
    for (let i = 0; i < 3; i++) {
      e = reduzirPlayer(e, { tipo: 'CONCLUIR_SERIE', reps: 10, cargaKg: 10, agora: t });
      t += 100_000;
      e = reduzirPlayer(e, { tipo: 'TICK', agora: t });
    }
    expect(e.fase).toBe('fim');
    expect(e.registradas.map((r) => [r.exercicioId, r.numero])).toEqual([
      ['a', 1],
      ['a', 2],
      ['b', 1],
    ]);
    expect(duracaoSeg(e)).toBe(200);
  });

  it('ignora eventos fora de fase', () => {
    const e = novo();
    expect(reduzirPlayer(e, { tipo: 'PULAR_DESCANSO' })).toBe(e);
    const d = reduzirPlayer(e, { tipo: 'CONCLUIR_SERIE', reps: 1, cargaKg: 1, agora: T0 });
    expect(reduzirPlayer(d, { tipo: 'CONCLUIR_SERIE', reps: 1, cargaKg: 1, agora: T0 })).toBe(d);
  });

  it('pular exercício avança e finaliza no último', () => {
    let e = reduzirPlayer(novo(), { tipo: 'PULAR_EXERCICIO', agora: T0 });
    expect([e.exIdx, e.serie]).toEqual([1, 1]);
    e = reduzirPlayer(e, { tipo: 'PULAR_EXERCICIO', agora: T0 + 1000 });
    expect(e.fase).toBe('fim');
  });

  it('estado é serializável (retomada)', () => {
    const e = reduzirPlayer(novo(), { tipo: 'CONCLUIR_SERIE', reps: 12, cargaKg: 20, agora: T0 });
    expect(JSON.parse(JSON.stringify(e))).toEqual(e);
  });
});
