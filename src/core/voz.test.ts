import { describe, expect, it } from 'vitest';
import {
  contagemRegressiva,
  FALA_FIM,
  falaProximo,
  falaSerie,
  falasDaTransicao,
  vozAtiva,
} from './voz';
import { iniciarPlayer, reduzirPlayer, type EstadoPlayer } from './player';
import type { ItemTreino } from './tipos';

const SUPINO: ItemTreino = { exercicioId: 'supino', series: 2, reps: [10, 12], descansoSeg: 60 };
const LEG: ItemTreino = { exercicioId: 'leg', series: 1, reps: 12, descansoSeg: 60 };
const AQ: ItemTreino = {
  exercicioId: 'mob',
  series: 1,
  tempoSeg: 60,
  descansoSeg: 0,
  aquecimento: true,
};
const NOMES: Record<string, string> = {
  supino: 'Supino na máquina',
  leg: 'Leg press 45°',
  mob: 'Mobilidade',
  remada: 'Remada',
};
const nomeDe = (id: string) => NOMES[id];
const carga = (id: string) => (id === 'supino' ? 25 : null);

describe('textos da voz', () => {
  it('série com carga e faixa, como no pedido', () => {
    expect(falaSerie('Supino na máquina', 2, 3, 25, SUPINO)).toBe(
      'Supino na máquina, série 2 de 3, 25 quilos, 10 a 12 repetições',
    );
  });
  it('carga decimal com vírgula; sem carga (peso corporal) não fala quilos; reps fixas e tempo', () => {
    expect(falaSerie('Supino', 1, 3, 22.5, SUPINO)).toContain('22,5 quilos');
    expect(falaSerie('Flexão', 1, 3, 0, { ...SUPINO, reps: 12 })).toBe(
      'Flexão, série 1 de 3, 12 repetições',
    );
    expect(falaSerie('Prancha', 1, 2, null, { ...SUPINO, reps: undefined, tempoSeg: 30 })).toBe(
      'Prancha, série 1 de 2, 30 segundos',
    );
  });
  it('voz só com voz E som ligados', () => {
    expect(vozAtiva({ voz: true, som: true })).toBe(true);
    expect(vozAtiva({ voz: true, som: false })).toBe(false);
    expect(vozAtiva({ voz: false, som: true })).toBe(false);
  });
  it('contagem 3, 2, 1 só no segundo exato (nada atrasado ao voltar do segundo plano)', () => {
    expect(contagemRegressiva(4, 3)).toBe('3');
    expect(contagemRegressiva(3, 2)).toBe('2');
    expect(contagemRegressiva(2, 1)).toBe('1');
    expect(contagemRegressiva(3, 3)).toBeNull(); // mesmo segundo: não repete
    expect(contagemRegressiva(1, 0)).toBeNull();
    expect(contagemRegressiva(5, 4)).toBeNull();
    expect(contagemRegressiva(30, 2)).toBeNull(); // pulou números: fica quieto
  });
});

describe('quando falar (transições do player)', () => {
  const ini = (itens: ItemTreino[]) =>
    iniciarPlayer({ sessaoId: 's', programaId: 'p', dia: 0, itens, agora: 0 });
  const passo = (e: EstadoPlayer, ev: Parameters<typeof reduzirPlayer>[1]) => {
    const d = reduzirPlayer(e, ev);
    return { d, falas: falasDaTransicao(e, d, nomeDe, carga) };
  };

  it('treino inteiro: série, próximo exercício, série do próximo, fim', () => {
    const e0 = ini([SUPINO, LEG]);
    expect(falasDaTransicao(null, e0, nomeDe, carga)).toEqual([
      'Supino na máquina, série 1 de 2, 25 quilos, 10 a 12 repetições',
    ]);
    // Concluiu a série 1: descanso no mesmo exercício → quieto.
    const a = passo(e0, { tipo: 'CONCLUIR_SERIE', reps: 12, cargaKg: 25, agora: 1000 });
    expect(a.falas).toEqual([]);
    // Fim do descanso → anuncia a série 2.
    const b = passo(a.d, { tipo: 'TICK', agora: 1000 + 61_000 });
    expect(b.falas).toEqual(['Supino na máquina, série 2 de 2, 25 quilos, 10 a 12 repetições']);
    // Última série do supino → descanso antes do leg press: "Próximo exercício".
    const c = passo(b.d, { tipo: 'CONCLUIR_SERIE', reps: 12, cargaKg: 25, agora: 70_000 });
    expect(c.falas).toEqual([falaProximo('Leg press 45°')]);
    // Um TICK no meio do descanso não repete.
    expect(passo(c.d, { tipo: 'TICK', agora: 80_000 }).falas).toEqual([]);
    const d = passo(c.d, { tipo: 'PULAR_DESCANSO' });
    expect(d.falas).toEqual(['Leg press 45°, série 1 de 1, 12 repetições']);
    const f = passo(d.d, { tipo: 'CONCLUIR_SERIE', reps: 12, cargaKg: 50, agora: 200_000 });
    expect(f.falas).toEqual([FALA_FIM]);
  });

  it('trocar de exercício anuncia o novo; aquecimento fala o passo', () => {
    const e0 = ini([AQ, SUPINO]);
    expect(falasDaTransicao(null, e0, nomeDe, carga)).toEqual(['Aquecimento: Mobilidade']);
    const a = passo(e0, { tipo: 'PULAR_EXERCICIO', agora: 1 });
    expect(a.falas[0]).toMatch(/^Supino na máquina, série 1 de 2/);
    const b = passo(a.d, { tipo: 'TROCAR_EXERCICIO', exercicioId: 'remada' });
    expect(b.falas).toEqual(['Remada, série 1 de 2, 10 a 12 repetições']);
  });

  it('sair sem séries não fala "treino concluído"', () => {
    const e0 = ini([SUPINO]);
    expect(passo(e0, { tipo: 'FINALIZAR', agora: 5 }).falas).toEqual([]);
  });
});
