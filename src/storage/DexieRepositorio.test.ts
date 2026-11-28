import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { DexieRepositorio } from './DexieRepositorio';
import { CONFIG_PADRAO, iniciarPlayer, type Sessao } from '../core';

const sess = (id: string, inicio: number): Sessao => ({
  id,
  programaId: 'p',
  dia: 0,
  inicio,
  fim: inicio + 1000,
  duracaoSeg: 1,
});

describe('DexieRepositorio', () => {
  it('últimas cargas, sessão ativa e backup ida e volta', async () => {
    const r = new DexieRepositorio('teste-' + Math.random());
    await r.salvarConfig({ ...CONFIG_PADRAO, metaSemanal: 4, onboardingConcluido: true });
    await r.salvarSessao(sess('a', 1), [
      { sessaoId: 'a', exercicioId: 'x', numero: 1, reps: 10, cargaKg: 20 },
    ]);
    await r.salvarSessao(sess('b', 2), [
      { sessaoId: 'b', exercicioId: 'x', numero: 1, reps: 12, cargaKg: 25 },
    ]);
    expect((await r.obterUltimasCargas('x'))[0]?.cargaKg).toBe(25);
    expect((await r.listarSessoes()).map((s) => s.id)).toEqual(['b', 'a']);

    const ativo = iniciarPlayer({ sessaoId: 'c', programaId: 'p', dia: 1, itens: [], agora: 5 });
    await r.salvarSessaoAtiva(ativo);

    const backup = JSON.parse(JSON.stringify(await r.exportar()));
    await r.apagarTudo();
    expect(await r.listarSessoes()).toEqual([]);
    expect((await r.obterConfig()).metaSemanal).toBe(3);

    await r.importar(backup);
    expect((await r.obterConfig()).metaSemanal).toBe(4);
    expect((await r.obterSessao('b'))?.series[0]?.cargaKg).toBe(25);
    expect((await r.obterSessaoAtiva())?.sessaoId).toBe('c');
  });
});
