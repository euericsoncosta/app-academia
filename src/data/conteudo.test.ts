/** Conteúdo da biblioteca e do guia: completo, curto e coerente com a animação. */
import { describe, expect, it } from 'vitest';
import { exercicios as base, faixasPorNivel } from './index';
import { guia } from './guia';
import { textosDe } from './textos';

// Os textos longos ficam num JSON à parte (fora do chunk principal); aqui os dois se juntam.
const exercicios = base.map((e) => ({ ...e, ...textosDe(e.id) }));
import { animacaoDe } from './animacoes';
import { normalizarBusca } from '../core/biblioteca';

describe('biblioteca: conteúdo de cada exercício', () => {
  it('todos têm músculos, execução, respiração e exatamente 3 erros comuns, em frases curtas', () => {
    for (const e of exercicios) {
      expect(e.musculos.length, e.id).toBeGreaterThan(0);
      expect(e.instrucoes.length, e.id).toBeGreaterThanOrEqual(3);
      expect(e.respiracao.length, e.id).toBeGreaterThan(10);
      expect(e.erros, e.id).toHaveLength(3);
      for (const t of [...e.instrucoes, ...e.erros, e.respiracao]) {
        expect(t.length, `${e.id}: ${t}`).toBeLessThanOrEqual(110);
      }
      expect(new Set(e.erros).size, e.id).toBe(3);
      // Auxiliares não repetem os principais.
      expect(
        e.auxiliares.filter((m) => e.musculos.includes(m)),
        e.id,
      ).toEqual([]);
    }
  });

  it('músculos principais = os destacados na animação do exercício', () => {
    for (const e of exercicios) {
      const anim = animacaoDe(e.id);
      expect(anim, e.id).toBeTruthy();
      expect([...e.musculos].sort(), e.id).toEqual([...anim!.musculos].sort());
    }
  });

  it('nenhum texto promete resultado', () => {
    const proibidas = ['garant', 'resultado rapido', 'emagre', 'queima', 'definicao em', 'cura'];
    const textos = exercicios.flatMap((e) => [...e.instrucoes, ...e.erros, e.respiracao, e.dica]);
    for (const t of [
      ...textos,
      ...guia.secoes.flatMap((s) => [...s.paragrafos, ...(s.lista ?? [])]),
    ]) {
      for (const p of proibidas) expect(normalizarBusca(t), t).not.toContain(p);
    }
  });

  it('faixa sugerida por nível sai das divisões do app', () => {
    expect(faixasPorNivel('leg-press-45', 'abc').map((f) => f.faixa)).toEqual([
      [10, 12],
      [8, 12],
      [8, 10],
    ]);
    for (const e of exercicios) {
      const f = faixasPorNivel(e.id, 'abc');
      expect(f, e.id).toHaveLength(3);
      for (const x of f) {
        expect(x.faixa, `${e.id} ${x.nivel}`).not.toBeNull();
        expect(x.faixa![0]).toBeLessThanOrEqual(x.faixa![1]);
      }
    }
  });
});

describe('guia de segurança', () => {
  const ids = guia.secoes.map((s) => s.id);
  it('tem todas as seções pedidas', () => {
    expect(ids).toEqual([
      'aquecimento',
      'respiracao',
      'tecnica',
      'descanso',
      'progressao',
      'parar',
      'profissional',
    ]);
  });
  it('lista os 4 sinais para parar e lembra que não substitui profissional', () => {
    const parar = normalizarBusca(guia.secoes.find((s) => s.id === 'parar')!.lista!.join(' '));
    for (const sinal of ['dor aguda', 'tontura', 'falta de ar', 'peito'])
      expect(parar).toContain(sinal);
    const aviso = normalizarBusca(guia.aviso);
    expect(aviso).toContain('nao substitui');
    expect(aviso).toContain('medico');
    expect(aviso).toContain('educacao fisica');
  });
});
