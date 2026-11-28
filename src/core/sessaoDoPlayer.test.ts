import { describe, expect, it } from 'vitest';
import { iniciarPlayer, reduzirPlayer, sessaoDoPlayer, type EstadoPlayer } from './player';
import type { ItemTreino } from './tipos';

const AQ: ItemTreino = {
  exercicioId: 'mob',
  series: 1,
  tempoSeg: 60,
  descansoSeg: 0,
  aquecimento: true,
};
const EX: ItemTreino = { exercicioId: 'supino', series: 1, reps: [10, 12], descansoSeg: 0 };
const ini = (itens: ItemTreino[]) =>
  iniciarPlayer({ sessaoId: 's', programaId: 'p', dia: 1, itens, agora: 1000 });

describe('sessão salva pelo player (dados das conquistas)', () => {
  it('aquecimento feito até o fim = completo; meta gravada; duração', () => {
    let e: EstadoPlayer = ini([AQ, EX]);
    e = reduzirPlayer(e, { tipo: 'INICIAR_CRONOMETRO', agora: 1000 });
    e = reduzirPlayer(e, { tipo: 'TICK', agora: 61_000 });
    e = reduzirPlayer(e, { tipo: 'CONCLUIR_SERIE', reps: 10, cargaKg: 20, agora: 91_000 });
    const s = sessaoDoPlayer(e, 4);
    expect(s).toMatchObject({
      id: 's',
      dia: 1,
      metaSemanal: 4,
      aquecimento: 'completo',
      duracaoSeg: 90,
    });
    expect(s.decisoesCarga).toBeUndefined();
  });
  it('pular um passo do aquecimento = pulado; sem aquecimento = campo ausente', () => {
    let e = reduzirPlayer(ini([AQ, EX]), { tipo: 'PULAR_EXERCICIO', agora: 2000 });
    e = reduzirPlayer(e, { tipo: 'CONCLUIR_SERIE', reps: 10, cargaKg: 20, agora: 3000 });
    expect(sessaoDoPlayer(e, 3).aquecimento).toBe('pulado');
    const sem = reduzirPlayer(ini([EX]), {
      tipo: 'CONCLUIR_SERIE',
      reps: 10,
      cargaKg: 20,
      agora: 3000,
    });
    expect('aquecimento' in sessaoDoPlayer(sem, 3)).toBe(false);
  });
  it('decisões de carga: uma por exercício, a última vale', () => {
    let e = ini([EX]);
    e = reduzirPlayer(e, {
      tipo: 'DECIDIR_SUGESTAO',
      decisao: { exercicioId: 'supino', tipo: 'subir', aceita: true },
    });
    e = reduzirPlayer(e, {
      tipo: 'DECIDIR_SUGESTAO',
      decisao: { exercicioId: 'supino', tipo: 'subir', aceita: false },
    });
    e = reduzirPlayer(e, { tipo: 'CONCLUIR_SERIE', reps: 10, cargaKg: 20, agora: 3000 });
    expect(sessaoDoPlayer(e, 3).decisoesCarga).toEqual([
      { exercicioId: 'supino', tipo: 'subir', aceita: false },
    ]);
  });
});
