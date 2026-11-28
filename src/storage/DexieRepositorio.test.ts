import 'fake-indexeddb/auto';
import Dexie from 'dexie';
import { describe, expect, it } from 'vitest';
import { DexieRepositorio } from './DexieRepositorio';
import { CONFIG_PADRAO, iniciarPlayer, validarBackup, type Config, type Sessao } from '../core';
import { faixaVigenteDe } from '../data';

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

  it('migração do IndexedDB v1 → v2: faixa inferida uma única vez, pela config da migração', async () => {
    const nome = 'migra-' + Math.random();
    // Banco como a v0.6.0 deixou: schema 1, séries sem faixa, usuário iniciante.
    const v1 = new Dexie(nome);
    v1.version(1).stores({
      sessoes: '&id, inicio, programaId',
      series_registradas: '++id, sessaoId, exercicioId, [exercicioId+sessaoId]',
      config: '&chave',
      sessao_ativa: '&chave',
    });
    const cfg: Config = {
      ...CONFIG_PADRAO,
      versao: 1,
      nivel: 'iniciante',
      onboardingConcluido: true,
    };
    await v1.table('config').put({ chave: 'atual', valor: cfg });
    await v1.table('sessoes').put(sess('a', 1));
    await v1.table('series_registradas').bulkAdd([
      { sessaoId: 'a', exercicioId: 'leg-press-45', numero: 1, reps: 10, cargaKg: 40 },
      { sessaoId: 'a', exercicioId: 'nao-existe', numero: 2, reps: 7, cargaKg: 5 },
    ]);
    v1.close();

    const r = new DexieRepositorio(nome, faixaVigenteDe);
    const series = await r.listarSeries();
    expect(series[0]).toMatchObject({ repsMin: 10, repsMax: 12, faixaInferida: true });
    expect(series[1]).toMatchObject({ repsMin: 7, repsMax: 7, faixaInferida: true });

    // Mudar o nível depois da migração não reescreve o passado, nem ao reabrir o banco.
    await r.salvarConfig({ ...(await r.obterConfig()), nivel: 'avancado' });
    const reaberto = new DexieRepositorio(nome, faixaVigenteDe);
    expect(await reaberto.listarSeries()).toEqual(series);
  });

  it('importar backup da v0.6.0 (schema 1) preenche a faixa pela config do backup', async () => {
    const r = new DexieRepositorio('imp-' + Math.random(), faixaVigenteDe);
    const bruto = {
      app: 'forja',
      versao: 1,
      exportadoEm: 1,
      config: { ...CONFIG_PADRAO, versao: 1, nivel: 'avancado', onboardingConcluido: true },
      sessoes: [sess('a', 1)],
      series: [{ sessaoId: 'a', exercicioId: 'leg-press-45', numero: 1, reps: 9, cargaKg: 40 }],
      sessaoAtiva: null,
    };
    const v = validarBackup(bruto);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    await r.importar(v.backup);
    expect((await r.listarSeries())[0]).toMatchObject({
      repsMin: 8,
      repsMax: 10,
      faixaInferida: true,
    });
    // O export seguinte já sai no schema 2, com a faixa.
    const exp = await r.exportar();
    expect(exp.versao).toBe(2);
    expect(exp.series[0]?.repsMin).toBe(8);
  });

  it('sessão ativa antiga (séries sem faixa) é salva com a faixa vigente', async () => {
    const r = new DexieRepositorio('ativa-' + Math.random(), faixaVigenteDe);
    await r.salvarConfig({ ...CONFIG_PADRAO, nivel: 'iniciante' });
    await r.salvarSessao(sess('a', 1), [
      { sessaoId: 'a', exercicioId: 'leg-press-45', numero: 1, reps: 10, cargaKg: 40 },
      {
        sessaoId: 'a',
        exercicioId: 'leg-press-45',
        numero: 2,
        reps: 10,
        cargaKg: 40,
        repsMin: 8,
        repsMax: 10,
      },
    ]);
    const [s1, s2] = (await r.obterSessao('a'))!.series;
    expect(s1).toMatchObject({ repsMin: 10, repsMax: 12, faixaInferida: true });
    expect(s2).toMatchObject({ repsMin: 8, repsMax: 10 });
    expect(s2?.faixaInferida).toBeUndefined();
  });
});
