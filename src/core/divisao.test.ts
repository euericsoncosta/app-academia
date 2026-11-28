import { describe, expect, it } from 'vitest';
import {
  alternativas,
  disponivel,
  equipamentoValido,
  gerarDivisao,
  programaPorId,
  tipoDivisao,
  todasCombinacoesDeEquipamento,
  TODO_EQUIPAMENTO,
} from './divisao';
import { indiceTreinoDoDia } from './treino';
import type { Nivel, Sessao } from './tipos';
import { exercicios, modelos } from '../data';

const NIVEIS: Nivel[] = ['iniciante', 'intermediario', 'avancado'];
const METAS = [2, 3, 4, 5, 6];
const grupo = (id: string) => exercicios.find((e) => e.id === id)!.grupo;

describe('divisão a partir da meta semanal', () => {
  it('meta 2 → A/B, 3/5/6 → ABC, 4 → superior/inferior', () => {
    expect(METAS.map(tipoDivisao)).toEqual(['ab', 'abc', 'ul', 'abc', 'abc']);
  });

  it('15 combinações (3 níveis × metas 2–6): nunca mais treinos distintos que a meta', () => {
    for (const n of NIVEIS)
      for (const m of METAS) {
        const p = gerarDivisao(n, m, modelos, exercicios);
        expect(p.dias.length).toBeLessThanOrEqual(m);
        expect(p.dias.length).toBe(
          ({ ab: 2, abc: 3, ul: 4 } as Record<string, number>)[tipoDivisao(m)],
        );
        expect(p.diasPorSemana).toBe(m);
        // Metas 5 e 6: o teto de volume (v0.9.0) encurta as sessões; até a meta 4, 4 exercícios ou mais.
        for (const d of p.dias) expect(d.itens.length).toBeGreaterThanOrEqual(m >= 5 ? 3 : 4);
      }
  });

  it('meta ≥ 3: nenhum grupo muscular em dois treinos seguidos da rotação', () => {
    for (const n of NIVEIS)
      for (const m of [3, 4, 5, 6]) {
        const dias = gerarDivisao(n, m, modelos, exercicios).dias;
        for (let i = 0; i < dias.length; i++) {
          const a = new Set(dias[i]!.itens.map((x) => grupo(x.exercicioId)));
          const b = dias[(i + 1) % dias.length]!.itens.map((x) => grupo(x.exercicioId));
          expect(
            b.filter((g) => a.has(g)),
            `${n} meta ${m} dia ${i}`,
          ).toEqual([]);
        }
      }
  });

  it('rotação independente do dia da semana: o próximo é o seguinte ao último feito', () => {
    const p = gerarDivisao('intermediario', 4, modelos, exercicios);
    const s = (dia: number, inicio: number): Sessao => ({
      id: String(inicio),
      programaId: p.id,
      dia,
      inicio,
      fim: inicio,
      duracaoSeg: 1,
    });
    expect(indiceTreinoDoDia(p, [])).toBe(0);
    expect(indiceTreinoDoDia(p, [s(0, 1), s(1, 2), s(2, 3)])).toBe(3);
    expect(indiceTreinoDoDia(p, [s(3, 9)])).toBe(0);
  });

  it('ids estáveis: iniciante com meta 3 continua sendo "iniciante-abc" (histórico antigo)', () => {
    expect(gerarDivisao('iniciante', 3, modelos, exercicios).id).toBe('iniciante-abc');
    expect(programaPorId('iniciante-abc', modelos)?.dias[2]?.titulo).toBe('Treino C');
    expect(programaPorId('inexistente-xyz', modelos)).toBeUndefined();
  });

  it('todos os textos de intermediário e avançado preenchidos', () => {
    for (const n of ['intermediario', 'avancado'] as const)
      for (const mod of Object.values(modelos[n])) {
        expect(mod.descricao.length).toBeGreaterThan(40);
        for (const d of mod.dias) expect(d.chamada && d.foco && d.titulo).toBeTruthy();
      }
  });
});

describe('equipamento disponível', () => {
  const combos = todasCombinacoesDeEquipamento();

  it('32 combinações: nenhum treino gerado usa equipamento desmarcado, sem repetir exercício no dia', () => {
    expect(combos).toHaveLength(32);
    for (const eq of combos)
      for (const n of NIVEIS)
        for (const m of METAS)
          for (const d of gerarDivisao(n, m, modelos, exercicios, eq).dias) {
            const ids = d.itens.map((i) => i.exercicioId);
            expect(new Set(ids).size).toBe(ids.length);
            for (const id of ids)
              expect(
                disponivel(
                  exercicios.find((e) => e.id === id)!,
                  eq,
                ),
              ).toBe(true);
          }
  });

  it('com máquinas, halteres ou barra marcados, todo dia tem pelo menos 2 exercícios', () => {
    for (const eq of combos.filter(equipamentoValido))
      for (const n of NIVEIS)
        for (const m of METAS)
          for (const d of gerarDivisao(n, m, modelos, exercicios, eq).dias)
            expect(
              d.itens.length,
              `${JSON.stringify(eq)} ${n} ${m} ${d.titulo}`,
            ).toBeGreaterThanOrEqual(2);
  });

  it('a troca preserva séries, reps e descanso do item original', () => {
    const semMaquinas = { ...TODO_EQUIPAMENTO, maquinas: false, polia: false };
    const p = gerarDivisao('iniciante', 3, modelos, exercicios, semMaquinas);
    const orig = modelos.iniciante.abc.dias[0]!.itens[0]!;
    const troc = p.dias[0]!.itens[0]!;
    expect(troc.exercicioId).not.toBe(orig.exercicioId);
    expect([troc.series, troc.reps, troc.descansoSeg]).toEqual([
      orig.series,
      orig.reps,
      orig.descansoSeg,
    ]);
  });
});

describe('alternativas', () => {
  it('mesmo grupo, equipamento disponível, sem o próprio exercício', () => {
    const alt = alternativas('supino-maquina', exercicios, TODO_EQUIPAMENTO);
    expect(alt.length).toBeGreaterThan(0);
    for (const a of alt) {
      expect(a.grupo).toBe('peito');
      expect(a.id).not.toBe('supino-maquina');
    }
    const soHalteres = {
      maquinas: false,
      polia: false,
      halteres: true,
      barra: false,
      barraFixa: false,
    };
    expect(alternativas('supino-maquina', exercicios, soHalteres).map((a) => a.id)).toEqual([
      'flexao-de-bracos',
      'supino-reto-halteres',
    ]);
  });
  it('respeita o nível do usuário (iniciante não recebe exercício avançado)', () => {
    const ids = alternativas('puxada-frontal', exercicios, TODO_EQUIPAMENTO, 'iniciante').map(
      (a) => a.id,
    );
    expect(ids).not.toContain('barra-fixa');
    expect(ids).toContain('remada-sentada-maquina');
  });
  it('exige pelo menos máquinas, halteres ou barra', () => {
    expect(
      equipamentoValido({
        maquinas: false,
        polia: true,
        halteres: false,
        barra: false,
        barraFixa: true,
      }),
    ).toBe(false);
    expect(equipamentoValido({ ...TODO_EQUIPAMENTO, maquinas: false })).toBe(true);
  });
});
