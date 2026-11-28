import { describe, expect, it } from 'vitest';
import {
  agruparPorGrupo,
  alternarFiltro,
  casaBusca,
  FILTRO_INICIAL,
  filtrarExercicios,
  normalizarBusca,
  ORDEM_GRUPOS,
} from './biblioteca';
import { alternativas, alternativasParaUsuario, TODO_EQUIPAMENTO } from './divisao';
import type { EquipamentoDisponivel } from './tipos';
import { exercicios } from '../data';

const so = (e: Partial<EquipamentoDisponivel>): EquipamentoDisponivel => ({
  maquinas: false,
  polia: false,
  halteres: false,
  barra: false,
  barraFixa: false,
  ...e,
});
const ids = (l: { id: string }[]) => l.map((e) => e.id);

describe('busca', () => {
  it('ignora acentos, maiúsculas e espaços extras', () => {
    expect(normalizarBusca('  Elevação   PÉLVICA ')).toBe('elevacao pelvica');
    expect(casaBusca('Elevação pélvica', 'elevacao')).toBe(true);
    expect(casaBusca('Elevação pélvica', 'ELEVAÇÃO')).toBe(true);
    expect(casaBusca('Tríceps francês com halter', 'triceps frances')).toBe(true);
    expect(casaBusca('Tríceps francês com halter', 'frances triceps')).toBe(true); // ordem livre
    expect(casaBusca('Supino na máquina', 'supino barra')).toBe(false);
    expect(casaBusca('Qualquer', '   ')).toBe(true);
  });
  it('encontra no catálogo com e sem acento', () => {
    const f = { ...FILTRO_INICIAL, soOQueTenho: false };
    const comAcento = filtrarExercicios(exercicios, { ...f, busca: 'Tríceps' }, TODO_EQUIPAMENTO);
    const semAcento = filtrarExercicios(exercicios, { ...f, busca: 'triceps' }, TODO_EQUIPAMENTO);
    expect(comAcento.length).toBeGreaterThan(0);
    expect(ids(semAcento)).toEqual(ids(comAcento));
  });
});

describe('filtros', () => {
  const todos = { ...FILTRO_INICIAL, soOQueTenho: false };
  it('sem filtro mostra o catálogo inteiro', () => {
    expect(filtrarExercicios(exercicios, todos, so({}))).toHaveLength(exercicios.length);
  });
  it('equipamento: qualquer um dos marcados; peso corporal = requer vazio', () => {
    const corporal = filtrarExercicios(
      exercicios,
      { ...todos, equipamentos: ['corporal'] },
      so({}),
    );
    expect(corporal.length).toBeGreaterThan(0);
    expect(corporal.every((e) => e.requer.length === 0)).toBe(true);
    const barraOuCorporal = filtrarExercicios(
      exercicios,
      { ...todos, equipamentos: ['barra', 'corporal'] },
      so({}),
    );
    expect(barraOuCorporal.every((e) => e.requer.length === 0 || e.requer.includes('barra'))).toBe(
      true,
    );
    expect(barraOuCorporal.length).toBeGreaterThan(corporal.length);
  });
  it('nível', () => {
    const av = filtrarExercicios(exercicios, { ...todos, niveis: ['avancado'] }, so({}));
    expect(av.length).toBeGreaterThan(0);
    expect(av.every((e) => e.nivel === 'avancado')).toBe(true);
  });
  it('"só o que tenho" usa o equipamento do Perfil (ligado por padrão)', () => {
    expect(FILTRO_INICIAL.soOQueTenho).toBe(true);
    const halteres = filtrarExercicios(exercicios, FILTRO_INICIAL, so({ halteres: true }));
    expect(halteres.every((e) => e.requer.length === 0 || e.requer.includes('halteres'))).toBe(
      true,
    );
    expect(ids(halteres)).toContain('flexao-de-bracos'); // peso corporal sempre está disponível
    expect(ids(halteres)).not.toContain('supino-maquina');
    expect(ids(halteres)).toContain('stiff'); // halteres OU barra
  });
  it('filtros combinam (E entre tipos de filtro)', () => {
    const r = filtrarExercicios(
      exercicios,
      { busca: 'rosca', equipamentos: ['halteres'], niveis: ['intermediario'], soOQueTenho: true },
      TODO_EQUIPAMENTO,
    );
    expect(ids(r)).toEqual(['rosca-halteres']);
  });
  it('alternarFiltro liga e desliga sem mutar', () => {
    const a = ['maquinas'] as const;
    expect(alternarFiltro(a, 'polia')).toEqual(['maquinas', 'polia']);
    expect(alternarFiltro(a, 'maquinas')).toEqual([]);
    expect(a).toEqual(['maquinas']);
  });
});

describe('agrupamento por grupo muscular', () => {
  it('ordem fixa dos grupos, contagens somam o total e grupos vazios saem', () => {
    const g = agruparPorGrupo(exercicios);
    expect(g.map((x) => x.grupo)).toEqual(ORDEM_GRUPOS.filter((k) => g.some((x) => x.grupo === k)));
    expect(g.reduce((a, x) => a + x.exercicios.length, 0)).toBe(exercicios.length);
    const soPeito = agruparPorGrupo(exercicios.filter((e) => e.grupo === 'peito'));
    expect(soPeito).toHaveLength(1);
    const nomes = soPeito[0]!.exercicios.map((e) => e.nome);
    expect(nomes).toEqual([...nomes].sort((a, b) => a.localeCompare(b, 'pt-BR')));
  });
});

describe('alternativas do usuário (mesma regra da troca no player)', () => {
  it('até o nível do usuário; sem nenhuma, aceita qualquer nível', () => {
    const iniciante = alternativasParaUsuario(
      'supino-maquina',
      exercicios,
      TODO_EQUIPAMENTO,
      'iniciante',
    );
    expect(iniciante.every((e) => e.nivel === 'iniciante')).toBe(true);
    expect(ids(iniciante)).toEqual(
      ids(alternativas('supino-maquina', exercicios, TODO_EQUIPAMENTO, 'iniciante')),
    );
    // Só barra fixa: no nível iniciante não há alternativa para puxada; cai para qualquer nível.
    const fixa = alternativasParaUsuario(
      'puxada-frontal',
      exercicios,
      so({ barraFixa: true }),
      'iniciante',
    );
    expect(ids(fixa)).toEqual(['barra-fixa']);
  });
});
