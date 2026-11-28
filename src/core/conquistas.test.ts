import { describe, expect, it } from 'vitest';
import {
  atualizarConquistas,
  avaliarConquistas,
  CONQUISTAS,
  semanasPerfeitasDe,
  type DadosConquistas,
} from './conquistas';
import { inicioDaSemana } from './datas';
import { CONFIG_PADRAO, type DecisaoCarga, type Sessao, type SerieRegistrada } from './tipos';
import { exercicio } from '../data';

// Exercícios por grupo (do catálogo real).
const PEITO = 'supino-maquina';
const COSTAS = 'puxada-frontal';
const PERNA = 'leg-press-45';

const SEG = new Date(2027, 0, 4, 10).getTime(); // segunda-feira
const dia = (n: number, h = 10) => new Date(2027, 0, 4 + n, h).getTime();

interface Treino {
  quando: number;
  ex: string[];
  aquecimento?: 'completo' | 'pulado';
  decisoes?: DecisaoCarga[];
  meta?: number;
}
let seq = 0;
function montar(treinos: Treino[], extra: Partial<DadosConquistas> = {}): DadosConquistas {
  const sessoes: Sessao[] = [];
  const series: SerieRegistrada[] = [];
  for (const t of treinos) {
    const id = `s${seq++}`;
    const s: Sessao = {
      id,
      programaId: 'p',
      dia: 0,
      inicio: t.quando,
      fim: t.quando + 3_600_000,
      duracaoSeg: 3600,
      metaSemanal: t.meta ?? 3,
    };
    if (t.aquecimento) s.aquecimento = t.aquecimento;
    if (t.decisoes) s.decisoesCarga = t.decisoes;
    sessoes.push(s);
    t.ex.forEach((e, i) =>
      series.push({ sessaoId: id, exercicioId: e, numero: i + 1, reps: 10, cargaKg: 20 }),
    );
  }
  return {
    sessoes,
    series,
    grupoDe: (id) => exercicio(id)?.grupo,
    metaAtual: 3,
    guiaSinaisVistoEm: null,
    exerciciosVistos: [],
    semanasPerfeitas: [],
    ...extra,
  };
}
const ids = (d: DadosConquistas, agora = dia(60)) =>
  Object.keys(avaliarConquistas(d, agora).obtidas).sort();

/** Semana boa: 3 treinos (seg, qua, sex) com grupos diferentes em dias seguidos. */
const semanaBoa = (offsetDias = 0, extra: Partial<Treino> = {}): Treino[] => [
  { quando: dia(offsetDias + 0), ex: [PEITO], ...extra },
  { quando: dia(offsetDias + 2), ex: [COSTAS], ...extra },
  { quando: dia(offsetDias + 4), ex: [PERNA], ...extra },
];

describe('cada conquista', () => {
  it('há 9 conquistas, todas com nome e regra em uma linha', () => {
    expect(CONQUISTAS).toHaveLength(9);
    for (const c of CONQUISTAS) {
      expect(c.nome.length).toBeGreaterThan(3);
      expect(c.regra).not.toContain('\n');
      expect(c.regra.length).toBeLessThanOrEqual(90);
    }
  });

  it('Primeira faísca: o 1º treino com pelo menos uma série', () => {
    expect(ids(montar([]))).toEqual([]);
    const sem = montar([{ quando: SEG, ex: [] }]);
    expect(ids(sem)).not.toContain('primeira-faisca');
    const d = montar([{ quando: SEG, ex: [PEITO] }]);
    expect(avaliarConquistas(d, dia(1)).obtidas['primeira-faisca']).toBe(SEG + 3_600_000);
  });

  it('Semana perfeita: meta batida sem repetir grupo em dias seguidos', () => {
    expect(ids(montar(semanaBoa()))).toContain('semana-perfeita');
    // Meta 3, só 2 treinos: não.
    expect(ids(montar(semanaBoa().slice(0, 2)))).not.toContain('semana-perfeita');
    // Peito na segunda e na terça (dias seguidos, mesmo grupo): não.
    const colada = montar([
      { quando: dia(0), ex: [PEITO] },
      { quando: dia(1), ex: [PEITO] },
      { quando: dia(3), ex: [PERNA] },
      { quando: dia(5), ex: [COSTAS] },
    ]);
    expect(ids(colada)).not.toContain('semana-perfeita');
    // Dias seguidos com grupos diferentes: pode.
    const seguidos = montar([
      { quando: dia(0), ex: [PEITO] },
      { quando: dia(1), ex: [PERNA] },
      { quando: dia(2), ex: [COSTAS] },
    ]);
    expect(ids(seguidos)).toContain('semana-perfeita');
  });

  it('Semana perfeita: avaliada assim que a meta é batida, e nunca desfeita', () => {
    const tres = semanaBoa();
    const quarta = montar(tres);
    const r = avaliarConquistas(quarta, dia(4, 12));
    expect(r.obtidas['semana-perfeita']).toBe(dia(4) + 3_600_000);
    expect(r.semanasPerfeitas).toEqual([inicioDaSemana(SEG)]);
    // Um 4º treino colado depois (sábado, perna de novo): a semana continua perfeita.
    const depois = montar([...tres, { quando: dia(5), ex: [PERNA] }]);
    expect(semanasPerfeitasDe(depois).has(inicioDaSemana(SEG))).toBe(true);
    // E a semana já reconhecida antes nunca sai, mesmo se o histórico mudar.
    const vazio = montar([], { semanasPerfeitas: [inicioDaSemana(SEG)] });
    expect(avaliarConquistas(vazio, dia(10)).semanasPerfeitas).toEqual([inicioDaSemana(SEG)]);
  });

  it('Ritmo de forja: 4 semanas perfeitas, não precisam ser seguidas', () => {
    const tres = [...semanaBoa(0), ...semanaBoa(7), ...semanaBoa(21)];
    expect(ids(montar(tres))).not.toContain('ritmo-de-forja');
    const quatro = montar([...tres, ...semanaBoa(35)]);
    const r = avaliarConquistas(quatro, dia(60));
    expect(r.semanasPerfeitas).toHaveLength(4);
    expect(r.obtidas['ritmo-de-forja']).toBe(dia(39) + 3_600_000);
  });

  it('Técnica primeiro: aquecimento completo em 5 treinos (pulado não conta)', () => {
    const quatro = [
      ...semanaBoa(0, { aquecimento: 'completo' }),
      { quando: dia(7), ex: [PEITO], aquecimento: 'completo' as const },
    ];
    expect(ids(montar(quatro))).not.toContain('tecnica-primeiro');
    const pulado = montar([...quatro, { quando: dia(9), ex: [COSTAS], aquecimento: 'pulado' }]);
    expect(ids(pulado)).not.toContain('tecnica-primeiro');
    const cinco = montar([...quatro, { quando: dia(9), ex: [COSTAS], aquecimento: 'completo' }]);
    expect(avaliarConquistas(cinco, dia(20)).obtidas['tecnica-primeiro']).toBe(dia(9) + 3_600_000);
  });

  it('Leitor atento: quando "Sinais para parar" ficou visível o tempo pedido', () => {
    expect(ids(montar([]))).not.toContain('leitor-atento');
    const d = montar([], { guiaSinaisVistoEm: 123 });
    expect(avaliarConquistas(d, 999).obtidas['leitor-atento']).toBe(123);
  });

  it('Carga honesta: aceitar manter ou reduzir; ignorar ou aceitar subir não conta', () => {
    const dec = (tipo: DecisaoCarga['tipo'], aceita: boolean): DecisaoCarga => ({
      exercicioId: PEITO,
      tipo,
      aceita,
    });
    expect(
      ids(montar([{ quando: SEG, ex: [PEITO], decisoes: [dec('reduzir', false)] }])),
    ).not.toContain('carga-honesta');
    expect(
      ids(montar([{ quando: SEG, ex: [PEITO], decisoes: [dec('subir', true)] }])),
    ).not.toContain('carga-honesta');
    expect(ids(montar([{ quando: SEG, ex: [PEITO], decisoes: [dec('manter', true)] }]))).toContain(
      'carga-honesta',
    );
    expect(ids(montar([{ quando: SEG, ex: [PEITO], decisoes: [dec('reduzir', true)] }]))).toContain(
      'carga-honesta',
    );
  });

  it('Primeiro degrau: aceitar subir num exercício com 3 treinos ou mais', () => {
    const subir: DecisaoCarga[] = [{ exercicioId: PEITO, tipo: 'subir', aceita: true }];
    const cedo = montar([
      { quando: dia(0), ex: [PEITO] },
      { quando: dia(2), ex: [PEITO], decisoes: subir },
    ]);
    expect(ids(cedo)).not.toContain('primeiro-degrau');
    const ok = montar([
      { quando: dia(0), ex: [PEITO] },
      { quando: dia(2), ex: [PEITO] },
      { quando: dia(4), ex: [PEITO], decisoes: subir },
    ]);
    expect(avaliarConquistas(ok, dia(9)).obtidas['primeiro-degrau']).toBe(dia(4) + 3_600_000);
    const ignorada = montar([
      { quando: dia(0), ex: [PEITO] },
      { quando: dia(2), ex: [PEITO] },
      { quando: dia(4), ex: [PEITO], decisoes: [{ ...subir[0]!, aceita: false }] },
    ]);
    expect(ids(ignorada)).not.toContain('primeiro-degrau');
  });

  it('Explorador: detalhe de 10 exercícios diferentes', () => {
    const nove = Array.from({ length: 9 }, (_, i) => `e${i}`);
    expect(ids(montar([], { exerciciosVistos: [...nove, 'e0'] }))).not.toContain('explorador');
    expect(ids(montar([], { exerciciosVistos: [...nove, 'e9'] }))).toContain('explorador');
  });

  it('Volta por cima: voltar depois de 14 dias ou mais sem treino', () => {
    expect(
      ids(
        montar([
          { quando: dia(0), ex: [PEITO] },
          { quando: dia(14), ex: [PEITO] },
        ]),
      ),
    ).not.toContain('volta-por-cima'); // 14 dias entre os inícios, mas menos de 14 entre o fim de um e o início do outro
    const d = montar([
      { quando: dia(0), ex: [PEITO] },
      { quando: dia(15), ex: [PEITO] },
    ]);
    expect(avaliarConquistas(d, dia(20)).obtidas['volta-por-cima']).toBe(dia(15) + 3_600_000);
    // O primeiro treino de todos não é "volta".
    expect(ids(montar([{ quando: dia(0), ex: [PEITO] }]))).not.toContain('volta-por-cima');
  });
});

describe('regra base: nada premia treino acima da meta nem dias seguidos do mesmo grupo', () => {
  /** Mesmo histórico + treinos em excesso → mesmas conquistas, nas mesmas datas. */
  function semGanho(base: Treino[], excesso: Treino[]) {
    const a = avaliarConquistas(montar(base), dia(80));
    const b = avaliarConquistas(
      montar([...base, ...excesso].sort((x, y) => x.quando - y.quando)),
      dia(80),
    );
    for (const [id, em] of Object.entries(b.obtidas)) {
      expect(
        a.obtidas[id as keyof typeof a.obtidas],
        `${id} apareceu só com excesso`,
      ).toBeDefined();
      expect(em, `${id} foi adiantada pelo excesso`).toBeGreaterThanOrEqual(
        a.obtidas[id as keyof typeof a.obtidas]!,
      );
    }
    expect(b.semanasPerfeitas.length).toBeLessThanOrEqual(a.semanasPerfeitas.length);
  }
  const subir = (ex: string): DecisaoCarga[] => [{ exercicioId: ex, tipo: 'subir', aceita: true }];

  it('treinos acima da meta semanal não adiantam nenhuma conquista', () => {
    const base = [
      ...semanaBoa(0, { aquecimento: 'completo' }),
      { quando: dia(7), ex: [PEITO], aquecimento: 'completo' as const },
    ];
    // 4º e 5º treinos na semana de meta 3, com aquecimento, subindo carga e reduzindo.
    const excesso: Treino[] = [
      { quando: dia(5), ex: [PEITO], aquecimento: 'completo', decisoes: subir(PEITO) },
      {
        quando: dia(6, 18),
        ex: [COSTAS],
        aquecimento: 'completo',
        decisoes: [{ exercicioId: COSTAS, tipo: 'reduzir', aceita: true }],
      },
    ];
    semGanho(base, excesso);
  });

  it('treinar o mesmo grupo em dias seguidos não conta para nada', () => {
    const base = [
      { quando: dia(0), ex: [PEITO] },
      { quando: dia(2), ex: [PEITO] },
    ];
    const excesso: Treino[] = [
      { quando: dia(1), ex: [PEITO], aquecimento: 'completo', decisoes: subir(PEITO) },
      { quando: dia(3), ex: [PEITO], aquecimento: 'completo' },
      { quando: dia(0, 19), ex: [PEITO], aquecimento: 'completo' }, // 2º treino no mesmo dia
    ];
    semGanho(base, excesso);
    expect(ids(montar([...base, ...excesso]))).not.toContain('primeiro-degrau');
  });

  it('meta gravada no treino vale para a semana dele (mudar a meta não muda o passado)', () => {
    const duas = montar(
      [
        { quando: dia(0), ex: [PEITO], meta: 2 },
        { quando: dia(2), ex: [COSTAS], meta: 2 },
      ],
      { metaAtual: 5 },
    );
    expect(ids(duas)).toContain('semana-perfeita');
  });
});

describe('retroatividade e comemoração única', () => {
  const vazio = {
    conquistas: {},
    semanasPerfeitas: [],
    conquistasIniciadas: false,
    avisoRetroativo: null,
    comemorar: [],
  };

  it('1ª avaliação: marca o histórico como retroativo, sem comemorar, com um único aviso', () => {
    const d = montar([...semanaBoa(0)], { guiaSinaisVistoEm: null });
    const r = atualizarConquistas(vazio, d, dia(30));
    expect(r.novas).toEqual([]);
    expect(r.campos.comemorar).toEqual([]);
    expect(r.campos.avisoRetroativo).toBe(2); // primeira faísca + semana perfeita
    expect(r.campos.conquistasIniciadas).toBe(true);
    expect(Object.values(r.campos.conquistas).every((c) => c!.retroativa)).toBe(true);
    // Rodar de novo não repete o aviso nem comemora.
    const r2 = atualizarConquistas(r.campos, d, dia(31));
    expect(r2.novas).toEqual([]);
    expect(r2.campos.comemorar).toEqual([]);
    expect(r2.campos.conquistas).toEqual(r.campos.conquistas);
  });

  it('sem histórico: nenhum aviso; depois, cada conquista comemora uma única vez', () => {
    const r0 = atualizarConquistas(vazio, montar([]), SEG);
    expect(r0.campos.avisoRetroativo).toBeNull();
    const t1 = montar([{ quando: dia(0), ex: [PEITO] }]);
    const r1 = atualizarConquistas(r0.campos, t1, dia(0, 12));
    expect(r1.novas).toEqual(['primeira-faisca']);
    expect(r1.campos.comemorar).toEqual(['primeira-faisca']);
    expect(r1.campos.conquistas['primeira-faisca']).toEqual({
      em: dia(0) + 3_600_000,
      retroativa: false,
    });
    // Comemorou (fila esvaziada pela UI) e avaliou de novo: não volta.
    const r2 = atualizarConquistas({ ...r1.campos, comemorar: [] }, t1, dia(0, 13));
    expect(r2.novas).toEqual([]);
    expect(r2.campos.comemorar).toEqual([]);
  });

  it('a config padrão começa não iniciada (1ª abertura da v0.8.0 é retroativa)', () => {
    expect(CONFIG_PADRAO.conquistasIniciadas).toBe(false);
    expect(CONFIG_PADRAO.conquistas).toEqual({});
  });
});
