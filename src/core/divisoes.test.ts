/** Bloco 2e: divisões à escolha, volume semanal, variação por ciclo e rotação. */
import { describe, expect, it } from 'vitest';
import {
  ajustarVolume,
  DIVISOES_POR_META,
  divisaoEfetiva,
  divisaoRecomendada,
  ehPrincipal,
  equipamentoValido,
  faixaVolume,
  gerarDivisao,
  GRUPOS,
  GRUPOS_PRINCIPAIS,
  disponivel,
  todasCombinacoesDeEquipamento,
  TODO_EQUIPAMENTO,
  volumeSemanal,
} from './divisao';
import { indiceTreinoDoDia } from './treino';
import { deveOferecerVariacao, semanasConcluidasNoCiclo, SEMANAS_POR_CICLO } from './ciclo';
import { mudarTreino, normalizarConfig } from './config';
import { avaliarConquistas } from './conquistas';
import { somarDias } from './datas';
import type { Nivel, Sessao, SerieRegistrada, TipoDivisao } from './tipos';
import { exercicio, exercicios, modelos } from '../data';

const NIVEIS: Nivel[] = ['iniciante', 'intermediario', 'avancado'];
const COMBOS = Object.entries(DIVISOES_POR_META).flatMap(([m, tipos]) =>
  tipos.map((tipo) => ({ meta: Number(m), tipo })),
);
const grupoDe = (id: string) => exercicio(id)?.grupo;
const gerar = (n: Nivel, meta: number, tipo: TipoDivisao, variacao = 0, equip = TODO_EQUIPAMENTO) =>
  gerarDivisao(n, meta, modelos, exercicios, equip, { tipo, variacao });

describe('divisões à escolha por meta', () => {
  it('opções pedidas, com a recomendada primeiro', () => {
    expect(DIVISOES_POR_META).toEqual({
      2: ['ab'],
      3: ['ab', 'abc', 'ulf'],
      4: ['ul', 'abcd'],
      5: ['ulppl', 'abc'],
      6: ['ppl2', 'abc'],
    });
    expect([2, 3, 4, 5, 6].map(divisaoRecomendada)).toEqual(['ab', 'ab', 'ul', 'ulppl', 'ppl2']);
  });
  it('divisão escolhida vale só se existir para a meta; senão a recomendada', () => {
    expect(divisaoEfetiva({ divisao: 'ulf', metaSemanal: 3 })).toBe('ulf');
    expect(divisaoEfetiva({ divisao: 'ulf', metaSemanal: 4 })).toBe('ul');
    expect(divisaoEfetiva({ divisao: null, metaSemanal: 6 })).toBe('ppl2');
    expect(divisaoEfetiva({ divisao: 'abc', metaSemanal: 6 })).toBe('abc');
  });
  it('usuário existente continua na divisão que usava; usuário novo fica na recomendada', () => {
    // config salva pela v0.8.0 (sem o campo `divisao`)
    expect(normalizarConfig({ onboardingConcluido: true, metaSemanal: 3 }).divisao).toBe('abc');
    expect(normalizarConfig({ onboardingConcluido: true, metaSemanal: 4 }).divisao).toBe('ul');
    expect(normalizarConfig({ onboardingConcluido: true, metaSemanal: 6 }).divisao).toBe('abc');
    expect(normalizarConfig({ onboardingConcluido: false }).divisao).toBeNull();
    expect(normalizarConfig({ onboardingConcluido: true, divisao: 'ulf' }).divisao).toBe('ulf');
    // e o programa gerado mantém o id antigo (histórico e rotação continuam)
    const c = normalizarConfig({ onboardingConcluido: true, metaSemanal: 3, nivel: 'iniciante' });
    expect(gerar('iniciante', 3, divisaoEfetiva(c)).id).toBe('iniciante-abc');
  });
  it('nunca mais treinos distintos que a meta', () => {
    for (const n of NIVEIS)
      for (const { meta, tipo } of COMBOS)
        expect(gerar(n, meta, tipo).dias.length).toBeLessThanOrEqual(meta);
  });
});

describe('treinos válidos em todas as combinações meta × divisão × nível × equipamento', () => {
  it(`${COMBOS.length} divisões × 3 níveis × 32 equipamentos`, () => {
    let n = 0;
    for (const nivel of NIVEIS)
      for (const { meta, tipo } of COMBOS)
        for (const equip of todasCombinacoesDeEquipamento()) {
          const p = gerar(nivel, meta, tipo, 0, equip);
          for (const d of p.dias) {
            const ids = d.itens.map((i) => i.exercicioId);
            expect(new Set(ids).size, `${nivel} ${tipo} repetido`).toBe(ids.length);
            for (const i of d.itens) {
              const ex = exercicio(i.exercicioId);
              expect(ex, i.exercicioId).toBeDefined();
              expect(disponivel(ex!, equip)).toBe(true);
              expect(i.series).toBeGreaterThanOrEqual(2);
              expect(i.reps ?? i.tempoSeg).toBeDefined();
            }
            if (equipamentoValido(equip))
              expect(
                d.itens.length,
                `${nivel} m${meta} ${tipo} ${d.titulo}`,
              ).toBeGreaterThanOrEqual(2);
          }
          // o teto de volume vale com qualquer equipamento (o ajuste roda depois da adaptação)
          const v = volumeSemanal(p.dias, meta, grupoDe);
          for (const g of GRUPOS) expect(v[g]).toBeLessThanOrEqual(faixaVolume(nivel, g, meta)[1]);
          n++;
        }
    expect(n).toBe(3 * COMBOS.length * 32);
  });
});

describe('volume semanal equivalente', () => {
  it('com todo o equipamento, toda divisão de cada meta e nível fica dentro da faixa de cada grupo', () => {
    for (const nivel of NIVEIS)
      for (const { meta, tipo } of COMBOS) {
        const v = volumeSemanal(gerar(nivel, meta, tipo).dias, meta, grupoDe);
        for (const g of GRUPOS) {
          const [min, max] = faixaVolume(nivel, g, meta);
          expect(v[g], `${nivel} meta ${meta} ${tipo} ${g}`).toBeGreaterThanOrEqual(min);
          expect(v[g], `${nivel} meta ${meta} ${tipo} ${g}`).toBeLessThanOrEqual(max);
        }
      }
  });
  it('faixas conservadoras: iniciante com teto menor', () => {
    // meta ≥ 3: piso 6 / 8 / 10; meta 2: piso 3; tetos 10 / 14 / 18
    expect(faixaVolume('iniciante', 'peito', 3)).toEqual([6, 10]);
    expect(faixaVolume('intermediario', 'peito', 4)).toEqual([8, 14]);
    expect(faixaVolume('avancado', 'peito', 6)).toEqual([10, 18]);
    for (const n of NIVEIS) expect(faixaVolume(n, 'costas', 2)[0]).toBe(3);
    expect(faixaVolume('avancado', 'biceps', 3)).toEqual([0, 12]);
    expect(faixaVolume('iniciante', 'biceps')[1]).toBeLessThan(
      faixaVolume('avancado', 'biceps')[1],
    );
  });
  it('nenhum grupo principal fica sem estímulo em nenhuma semana (qualquer janela de `meta` treinos)', () => {
    for (const nivel of NIVEIS)
      for (const { meta, tipo } of COMBOS) {
        const dias = gerar(nivel, meta, tipo).dias;
        for (let ini = 0; ini < dias.length; ini++) {
          const janela = Array.from({ length: meta }, (_, k) => dias[(ini + k) % dias.length]!);
          const grupos = new Set(janela.flatMap((d) => d.itens.map((i) => grupoDe(i.exercicioId))));
          for (const g of GRUPOS_PRINCIPAIS)
            expect(grupos.has(g), `${nivel} m${meta} ${tipo} início ${ini}: ${g}`).toBe(true);
        }
      }
  });
  it('meta ≥ 3: nenhum grupo repete em treinos seguidos, exceto em dias de corpo inteiro', () => {
    let pares = 0;
    for (const nivel of NIVEIS)
      for (const { meta, tipo } of COMBOS.filter((c) => c.meta >= 3)) {
        const dias = gerar(nivel, meta, tipo).dias;
        for (let i = 0; i < dias.length; i++) {
          const a = dias[i]!;
          const b = dias[(i + 1) % dias.length]!;
          if (a.corpoInteiro || b.corpoInteiro) continue;
          const ga = new Set(a.itens.map((x) => grupoDe(x.exercicioId)));
          expect(
            b.itens.map((x) => grupoDe(x.exercicioId)).filter((g) => ga.has(g)),
            `${nivel} ${tipo} ${a.titulo}→${b.titulo}`,
          ).toEqual([]);
          pares++;
        }
      }
    expect(pares).toBeGreaterThan(50);
  });
  it('mais treinos não é mais volume: na meta 6 o iniciante faz sessões mais curtas', () => {
    const series = (meta: number, tipo: TipoDivisao) =>
      gerar('iniciante', meta, tipo).dias[1]!.itens.reduce((a, i) => a + i.series, 0);
    expect(series(6, 'abc')).toBeLessThan(series(3, 'abc'));
  });
});

describe('variação por ciclo', () => {
  it('principais nunca mudam; acessórios trocam por mesmo grupo e mesmo padrão', () => {
    let trocas = 0;
    for (const nivel of NIVEIS)
      for (const { meta, tipo } of COMBOS) {
        const v0 = gerar(nivel, meta, tipo, 0);
        for (const v of [1, 2, 3]) {
          const vn = gerar(nivel, meta, tipo, v);
          expect(vn.id).toBe(v0.id); // histórico e rotação continuam
          v0.dias.forEach((d, k) => {
            const outro = vn.dias[k]!;
            const principais = (dd: typeof d) =>
              dd.itens
                .filter((i) => ehPrincipal(exercicio(i.exercicioId)!))
                .map((i) => i.exercicioId);
            expect(principais(outro)).toEqual(principais(d));
            for (const it of outro.itens) {
              const ex = exercicio(it.exercicioId)!;
              if (ehPrincipal(ex)) continue;
              const orig = d.itens.find((x) => {
                const o = exercicio(x.exercicioId)!;
                return o.grupo === ex.grupo && o.padrao === ex.padrao;
              });
              expect(orig, `${tipo} v${v}: ${ex.id} sem par do mesmo grupo e padrão`).toBeDefined();
              if (orig!.exercicioId !== it.exercicioId) trocas++;
            }
          });
        }
      }
    expect(trocas).toBeGreaterThan(100);
  });
  it('exemplo: voador vira crucifixo na polia e mesa flexora vira cadeira flexora', () => {
    const ids = (v: number) =>
      gerar('iniciante', 4, 'ul', v).dias.flatMap((d) => d.itens.map((i) => i.exercicioId));
    expect(ids(0)).toContain('voador-peck-deck');
    expect(ids(0)).toContain('mesa-flexora');
    expect(ids(1)).toContain('cadeira-flexora');
    expect(ids(1)).not.toContain('mesa-flexora');
    // crossover é intermediário: para o intermediário, o voador varia para ele
    const int = gerar('intermediario', 3, 'abc', 1).dias[0]!.itens.map((i) => i.exercicioId);
    expect(int).toContain('crossover-polia');
  });
  it('empurrar/puxar/pernas ×2: a 2ª metade da semana tem acessórios diferentes da 1ª', () => {
    const d = gerar('intermediario', 6, 'ppl2').dias;
    const ids = (k: number) => d[k]!.itens.map((i) => i.exercicioId).join();
    expect(ids(3)).not.toBe(ids(0));
    expect(gerar('intermediario', 6, 'abc').dias.length).toBe(3); // ABC ×2 repete os mesmos 3
  });
  it('a cada 6 semanas concluídas com treino na divisão, oferece nova variação', () => {
    const seg = new Date(2027, 0, 4, 10).getTime();
    const s = (dias: number, programaId = 'iniciante-ab'): Sessao => {
      const inicio = somarDias(seg, dias);
      return { id: String(dias), programaId, dia: 0, inicio, fim: inicio, duracaoSeg: 1 };
    };
    const sessoes = [0, 7, 14, 21, 28, 35].map((d) => s(d));
    const agora = somarDias(seg, 41); // domingo da 6ª semana, ainda não terminou
    expect(semanasConcluidasNoCiclo(sessoes, 'iniciante-ab', null, agora)).toBe(5);
    expect(deveOferecerVariacao(sessoes, 'iniciante-ab', null, agora)).toBe(false);
    expect(deveOferecerVariacao(sessoes, 'iniciante-ab', null, somarDias(seg, 42))).toBe(true);
    expect(SEMANAS_POR_CICLO).toBe(6);
    // semana parada não conta; outra divisão não conta; antes do início do ciclo não conta
    const comPausa = [0, 7, 14, 35, 42].map((d) => s(d));
    expect(semanasConcluidasNoCiclo(comPausa, 'iniciante-ab', null, somarDias(seg, 60))).toBe(5);
    expect(semanasConcluidasNoCiclo(sessoes, 'iniciante-abc', null, somarDias(seg, 60))).toBe(0);
    expect(
      semanasConcluidasNoCiclo(sessoes, 'iniciante-ab', somarDias(seg, 14), somarDias(seg, 60)),
    ).toBe(4);
  });
});

describe('rotação ao mudar de divisão', () => {
  it('recomeça no 1º treino, mesmo voltando a uma divisão já usada', () => {
    const p = gerar('iniciante', 3, 'abc');
    const s = (dia: number, inicio: number): Sessao => ({
      id: String(inicio),
      programaId: p.id,
      dia,
      inicio,
      fim: inicio,
      duracaoSeg: 1,
    });
    const antigas = [s(0, 1), s(1, 2)];
    expect(indiceTreinoDoDia(p, antigas)).toBe(2);
    expect(indiceTreinoDoDia(p, antigas, 10)).toBe(0); // voltou para o ABC em t=10
    expect(indiceTreinoDoDia(p, [...antigas, s(0, 11)], 10)).toBe(1);
  });
});

describe('conquistas com corpo inteiro (elegibilidade: mesmo grupo no mesmo dia ou no anterior)', () => {
  const montar = (tipo: TipoDivisao, diasDaSemana: number[]) => {
    const p = gerar('iniciante', 3, tipo);
    const seg = new Date(2027, 0, 4, 10).getTime();
    const sessoes: Sessao[] = [];
    const series: SerieRegistrada[] = [];
    diasDaSemana.forEach((dd, k) => {
      const inicio = somarDias(seg, dd);
      const dia = p.dias[k % p.dias.length]!;
      sessoes.push({
        id: `s${k}`,
        programaId: p.id,
        dia: k,
        inicio,
        fim: inicio + 3_600_000,
        duracaoSeg: 3600,
        metaSemanal: 3,
      });
      dia.itens.forEach((i, n) =>
        series.push({
          sessaoId: `s${k}`,
          exercicioId: i.exercicioId,
          numero: n,
          reps: 10,
          cargaKg: 20,
        }),
      );
    });
    const r = avaliarConquistas(
      {
        sessoes,
        series,
        grupoDe,
        metaAtual: 3,
        guiaSinaisVistoEm: null,
        exerciciosVistos: [],
        semanasPerfeitas: [],
      },
      somarDias(seg, 30),
    );
    return r.obtidas['semana-perfeita'] !== undefined;
  };
  it('corpo inteiro A/B/A com 1 dia livre entre as sessões (seg/qua/sex) é semana perfeita', () => {
    expect(montar('ab', [0, 2, 4])).toBe(true);
  });
  it('corpo inteiro em dias seguidos (seg/ter/qua) não é: repete os mesmos grupos', () => {
    expect(montar('ab', [0, 1, 2])).toBe(false);
  });
  it('superior/inferior/corpo inteiro: seg/ter/qui conta; seg/ter/qua não (corpo inteiro colado no inferior)', () => {
    expect(montar('ulf', [0, 1, 3])).toBe(true);
    expect(montar('ulf', [0, 1, 2])).toBe(false);
  });
  it('ABC em dias seguidos conta (grupos diferentes)', () => {
    expect(montar('abc', [0, 1, 2])).toBe(true);
  });
});

describe('mudar nível, meta ou divisão', () => {
  const base = {
    nivel: 'iniciante' as Nivel,
    metaSemanal: 3,
    divisao: 'abc' as TipoDivisao | null,
  };
  it('trocar de divisão recomeça rotação e ciclo e zera a variação', () => {
    expect(mudarTreino(base, { divisao: 'ulf' }, 99)).toEqual({
      divisao: 'ulf',
      divisaoDesde: 99,
      cicloDesde: 99,
      variacao: 0,
    });
  });
  it('mudar a meta mantendo a divisão (ABC de 3 para 6 dias) não recomeça nada', () => {
    expect(mudarTreino(base, { metaSemanal: 6 }, 99)).toEqual({ metaSemanal: 6, divisao: 'abc' });
  });
  it('meta em que a divisão não existe: passa para a recomendada e recomeça', () => {
    expect(mudarTreino(base, { metaSemanal: 4 }, 99)).toMatchObject({
      divisao: 'ul',
      divisaoDesde: 99,
    });
  });
  it('mudar o nível recomeça (outros exercícios), mantendo a divisão', () => {
    expect(mudarTreino(base, { nivel: 'avancado' }, 99)).toMatchObject({
      divisao: 'abc',
      variacao: 0,
      cicloDesde: 99,
    });
  });
});

describe('piso de volume (sentido inverso do ajuste)', () => {
  const ex = (id: string) => exercicio(id)!;
  const dia = (titulo: string, itens: [string, number][]) => ({
    titulo,
    foco: '',
    chamada: '',
    itens: itens.map(([exercicioId, series]) => ({
      exercicioId,
      series,
      reps: [10, 12] as [number, number],
      descansoSeg: 60,
    })),
  });
  const vol = (dias: Parameters<typeof volumeSemanal>[0], meta: number) =>
    volumeSemanal(dias, meta, grupoDe);

  it('primeiro sobe séries (até 4 por exercício), sem adicionar exercício se isso bastar', () => {
    // posterior: 1 exercício de 2 séries, 3 treinos, meta 3 → 2/semana; piso do iniciante = 6
    const dias = [
      dia('A', [['mesa-flexora', 2]]),
      dia('B', [['supino-maquina', 3]]),
      dia('C', [['puxada-frontal', 3]]),
    ];
    const r = ajustarVolume(dias, 3, 'iniciante', exercicios);
    const posterior = r[0]!.itens.filter((i) => ex(i.exercicioId).grupo === 'posterior');
    expect(posterior[0]).toMatchObject({ exercicioId: 'mesa-flexora', series: 4 });
    expect(vol(r, 3).posterior).toBeGreaterThanOrEqual(6);
    expect(posterior.length).toBe(2); // 4 séries não bastam (4/sem): entra um acessório
    expect(ehPrincipal(ex(posterior[1]!.exercicioId))).toBe(false);
    expect(posterior[1]!.exercicioId).toBe('cadeira-flexora'); // mesmo grupo, nível ≤ iniciante
  });

  it('o acessório entra num dia que já treina o grupo (não cria grupo em treino seguido)', () => {
    const dias = [
      dia('A', [['mesa-flexora', 2]]),
      dia('B', [['supino-maquina', 4]]),
      dia('C', [['puxada-frontal', 4]]),
    ];
    const r = ajustarVolume(dias, 3, 'iniciante', exercicios);
    expect(r[1]!.itens.every((i) => ex(i.exercicioId).grupo === 'peito')).toBe(true);
    expect(r[2]!.itens.every((i) => ex(i.exercicioId).grupo === 'costas')).toBe(true);
  });

  it('respeita o equipamento: sem máquinas, o acessório de posterior não é de máquina', () => {
    const soHalteres = {
      maquinas: false,
      polia: false,
      halteres: true,
      barra: false,
      barraFixa: false,
    };
    const dias = [
      dia('A', [['stiff', 2]]),
      dia('B', [['supino-reto-halteres', 4]]),
      dia('C', [['remada-curvada-halteres', 4]]),
    ];
    const r = ajustarVolume(dias, 3, 'avancado', exercicios, soHalteres);
    for (const d of r)
      for (const i of d.itens) expect(disponivel(ex(i.exercicioId), soHalteres)).toBe(true);
  });

  it('nunca passa do teto ao subir', () => {
    for (const nivel of NIVEIS)
      for (const { meta, tipo } of COMBOS)
        for (const equip of todasCombinacoesDeEquipamento()) {
          const v = vol(gerar(nivel, meta, tipo, 0, equip).dias, meta);
          for (const g of GRUPOS) expect(v[g]).toBeLessThanOrEqual(faixaVolume(nivel, g, meta)[1]);
        }
  });

  it('usuário existente (iniciante, ABC, meta 3): mesma divisão e id, posterior sobe ao piso de 6', () => {
    const p = gerar('iniciante', 3, 'abc');
    expect(p.id).toBe('iniciante-abc');
    const c = p.dias[2]!.itens.map((i) => `${i.exercicioId}×${i.series}`);
    expect(c).toContain('mesa-flexora×4');
    expect(vol(p.dias, 3).posterior).toBeGreaterThanOrEqual(6);
  });
});
