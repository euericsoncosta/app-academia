import { describe, expect, it } from 'vitest';
import {
  categoriaCarga,
  reduzirDezPorCento,
  sugerirCarga,
  type SessaoDoExercicio,
} from './progressao';
import { INCREMENTOS_PADRAO, type Exercicio, type ItemTreino } from './tipos';

const supino: Pick<Exercicio, 'id' | 'requer'> = { id: 'supino-maquina', requer: ['maquinas'] };
const item: ItemTreino = {
  exercicioId: 'supino-maquina',
  series: 3,
  reps: [10, 12],
  descansoSeg: 60,
};

let t = 1000;
const sessao = (series: [number, number][], exercicioId = 'supino-maquina'): SessaoDoExercicio => {
  const id = `s${t}`;
  return {
    inicio: t++,
    series: series.map(([cargaKg, reps], i) => ({
      sessaoId: id,
      exercicioId,
      numero: i + 1,
      reps,
      cargaKg,
    })),
  };
};
const todas = (carga: number, reps: number): [number, number][] => [
  [carga, reps],
  [carga, reps],
  [carga, reps],
];

describe('progressão de carga', () => {
  it('primeira sessão: sem sugestão', () => {
    expect(sugerirCarga(item, supino, [], INCREMENTOS_PADRAO)).toBeNull();
    expect(sugerirCarga(item, supino, [sessao(todas(20, 12))], INCREMENTOS_PADRAO)).toBeNull();
  });

  it('subir: 2 sessões seguidas com todas as séries no topo e a mesma carga (máquina +5)', () => {
    const s = sugerirCarga(
      item,
      supino,
      [sessao(todas(20, 12)), sessao(todas(20, 12))],
      INCREMENTOS_PADRAO,
    );
    expect(s).toMatchObject({ tipo: 'subir', cargaKg: 25, cargaAnteriorKg: 20 });
  });

  it('não sobe se uma série ficou abaixo do topo ou se a carga mudou entre as sessões', () => {
    const umaAbaixo: [number, number][] = [
      [20, 12],
      [20, 12],
      [20, 11],
    ];
    expect(
      sugerirCarga(item, supino, [sessao(todas(20, 12)), sessao(umaAbaixo)], INCREMENTOS_PADRAO),
    ).toBeNull();
    expect(
      sugerirCarga(
        item,
        supino,
        [sessao(todas(15, 12)), sessao(todas(20, 12))],
        INCREMENTOS_PADRAO,
      ),
    ).toBeNull();
  });

  it('incrementos por equipamento: barra +2,5 (total), halteres +2 (por halter), configuráveis', () => {
    const barra = { id: 'supino-reto-barra', requer: ['barra' as const] };
    const halter = { id: 'supino-reto-halteres', requer: ['halteres' as const] };
    const h = (id: string) => [sessao(todas(40, 12), id), sessao(todas(40, 12), id)];
    expect(
      sugerirCarga({ ...item, exercicioId: barra.id }, barra, h(barra.id), INCREMENTOS_PADRAO)
        ?.cargaKg,
    ).toBe(42.5);
    expect(
      sugerirCarga({ ...item, exercicioId: halter.id }, halter, h(halter.id), INCREMENTOS_PADRAO)
        ?.cargaKg,
    ).toBe(42);
    expect(
      sugerirCarga(item, supino, h('supino-maquina'), { ...INCREMENTOS_PADRAO, maquina: 10 })
        ?.cargaKg,
    ).toBe(50);
  });

  it('manter: 2 sessões sem atingir o mínimo em nenhuma série', () => {
    const s = sugerirCarga(
      item,
      supino,
      [sessao(todas(30, 8)), sessao(todas(30, 9))],
      INCREMENTOS_PADRAO,
    );
    expect(s).toMatchObject({ tipo: 'manter', cargaKg: 30 });
  });

  it('reduzir ~10% na terceira, arredondado ao incremento e pelo menos um incremento abaixo', () => {
    const h = [sessao(todas(50, 7)), sessao(todas(50, 8)), sessao(todas(50, 9))];
    expect(sugerirCarga(item, supino, h, INCREMENTOS_PADRAO)).toMatchObject({
      tipo: 'reduzir',
      cargaKg: 45,
    });
    expect(reduzirDezPorCento(20, 5)).toBe(15); // 18 → 20 arredondado, mas nunca igual: 15
    expect(reduzirDezPorCento(42.5, 2.5)).toBe(37.5);
    expect(reduzirDezPorCento(4, 5)).toBe(0);
  });

  it('se alguma série atingiu o mínimo, não sugere manter nem reduzir', () => {
    const h = [
      sessao([
        [30, 8],
        [30, 10],
        [30, 8],
      ]),
      sessao(todas(30, 8)),
    ];
    expect(sugerirCarga(item, supino, h, INCREMENTOS_PADRAO)).toBeNull();
  });

  it('exercício trocado tem histórico próprio: séries de outro exercício nunca contam', () => {
    // O usuário trocou o supino pela flexão numa sessão: ela não conta para o supino.
    const h = [
      sessao(todas(20, 12)),
      sessao(todas(0, 15), 'flexao-de-bracos'),
      sessao(todas(20, 12)),
    ];
    expect(sugerirCarga(item, supino, h, INCREMENTOS_PADRAO)).toMatchObject({
      tipo: 'subir',
      cargaKg: 25,
    });
    const misturada = [sessao(todas(20, 12)), sessao(todas(20, 12), 'supino-reto-halteres')];
    expect(sugerirCarga(item, supino, misturada, INCREMENTOS_PADRAO)).toBeNull();
  });

  it('peso corporal, exercício por tempo e aquecimento: sem sugestão', () => {
    const corpo = { id: 'flexao-de-bracos', requer: [] };
    const h = [sessao(todas(0, 15), corpo.id), sessao(todas(0, 15), corpo.id)];
    expect(
      sugerirCarga({ ...item, exercicioId: corpo.id }, corpo, h, INCREMENTOS_PADRAO),
    ).toBeNull();
    expect(sugerirCarga({ ...item, tempoSeg: 30 }, supino, [], INCREMENTOS_PADRAO)).toBeNull();
    expect(sugerirCarga({ ...item, aquecimento: true }, supino, [], INCREMENTOS_PADRAO)).toBeNull();
  });

  it('categoria de carga pelo equipamento', () => {
    expect(categoriaCarga({ requer: ['polia'] })).toBe('maquina');
    expect(categoriaCarga({ requer: ['halteres', 'barra'] })).toBe('halteres');
    expect(categoriaCarga({ requer: ['barra'] })).toBe('barra');
    expect(categoriaCarga({ requer: [] })).toBeNull();
  });
});
