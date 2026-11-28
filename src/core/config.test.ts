import { describe, expect, it } from 'vitest';
import { aquecimentoAtivo, avisoMetaAlta, normalizarConfig } from './config';
import { CONFIG_PADRAO, INCREMENTOS_PADRAO } from './tipos';

describe('aquecimento por nível', () => {
  it('padrão: automático (ligado no Iniciante, desligado nos demais)', () => {
    const c = normalizarConfig(null);
    expect(c.aquecimento).toBeNull();
    expect(aquecimentoAtivo({ ...c, nivel: 'iniciante' })).toBe(true);
    expect(aquecimentoAtivo({ ...c, nivel: 'intermediario' })).toBe(false);
    expect(aquecimentoAtivo({ ...c, nivel: 'avancado' })).toBe(false);
  });

  it('escolha explícita é respeitada em qualquer nível', () => {
    expect(aquecimentoAtivo({ aquecimento: false, nivel: 'iniciante' })).toBe(false);
    expect(aquecimentoAtivo({ aquecimento: true, nivel: 'avancado' })).toBe(true);
  });

  it('migração da v0.5.0: true (escolha explícita) é mantido; false vira automático', () => {
    const { incrementos: _i, ...antiga } = CONFIG_PADRAO;
    expect(normalizarConfig({ ...antiga, aquecimento: true }).aquecimento).toBe(true);
    expect(normalizarConfig({ ...antiga, aquecimento: false }).aquecimento).toBeNull();
  });

  it('a partir da v0.6.0, false salvo junto com incrementos é escolha do usuário', () => {
    expect(normalizarConfig({ ...CONFIG_PADRAO, aquecimento: false }).aquecimento).toBe(false);
  });

  it('completa incrementos e equipamentos faltantes', () => {
    const c = normalizarConfig({
      incrementos: { maquina: 10 } as never,
      equipamentos: { halteres: false } as never,
    });
    expect(c.incrementos).toEqual({ ...INCREMENTOS_PADRAO, maquina: 10 });
    expect(c.equipamentos.halteres).toBe(false);
    expect(c.equipamentos.maquinas).toBe(true);
  });
});

describe('aviso de meta alta', () => {
  it('só para iniciante com 5 ou 6 dias; nunca bloqueia (só texto)', () => {
    expect(avisoMetaAlta('iniciante', 6)).toMatch(/3 a 4 dias/);
    expect(avisoMetaAlta('iniciante', 5)).toMatch(/3 a 4 dias/);
    for (const m of [2, 3, 4]) expect(avisoMetaAlta('iniciante', m)).toBeNull();
    for (const n of ['intermediario', 'avancado'] as const)
      for (const m of [2, 3, 4, 5, 6]) expect(avisoMetaAlta(n, m)).toBeNull();
  });
});
