import { describe, expect, it } from 'vitest';
import {
  direcao,
  distancia,
  duracaoCiclo,
  estadoNoTempo,
  ik2,
  lerpPose,
  normalizar,
  pontosDaPose,
  poseNoProgresso,
  posicaoEfetor,
  sinalDobra,
  suavizar,
  TEMPOS_PADRAO,
  verificarAnimacao,
  COMPRIMENTOS as L,
  type Pose,
  type Vec,
} from '.';
import { animacoes } from '../../data/animacoes';

const EM_PE: Pose = {
  raiz: [100, 80],
  tronco: -90,
  cabeca: 0,
  bracoProx: { ombro: 180, cotovelo: 0, punho: 0 },
  bracoDist: { ombro: 180, cotovelo: 0, punho: 0 },
  pernaProx: { quadril: 180, joelho: 0, tornozelo: -90 },
  pernaDist: { quadril: 180, joelho: 0, tornozelo: -90 },
};
const perto = (a: Vec, b: Vec, tol = 1e-6) => expect(distancia(a, b)).toBeLessThan(tol);

describe('cinemática direta', () => {
  it('em pé: ombro acima do quadril, tornozelo abaixo, pé para a frente', () => {
    const p = pontosDaPose(EM_PE);
    perto(p.ombro, [100, 80 - L.tronco]);
    perto(p.pernaProx.ponta, [100, 80 + L.coxa + L.canela]);
    perto(p.pernaProx.extremidade, [100 + L.pe, 80 + L.coxa + L.canela]);
    perto(p.bracoProx.ponta, [100, 80 - L.tronco + L.braco + L.antebraco]);
  });
  it('joelho positivo flexiona para trás', () => {
    const p = pontosDaPose({ ...EM_PE, pernaProx: { quadril: 180, joelho: 90, tornozelo: -90 } });
    expect(p.pernaProx.ponta[0]).toBeLessThan(100);
  });
});

describe('cinemática inversa', () => {
  it('ik2 alcança o alvo e respeita o lado da dobra', () => {
    const base: Vec = [0, 0];
    const alvo: Vec = [40, 20];
    for (const s of [1, -1] as const) {
      const [a1, a2] = ik2(base, alvo, 30, 27, s);
      const meio: Vec = [30 * Math.cos((a1 * Math.PI) / 180), 30 * Math.sin((a1 * Math.PI) / 180)];
      const fim: Vec = [meio[0] + 27 * direcao(a2)[0], meio[1] + 27 * direcao(a2)[1]];
      perto(fim, alvo, 1e-6);
    }
  });
  it('sinalDobra é compatível com ik2 (reproduz a mesma dobra)', () => {
    const pose = { ...EM_PE, bracoProx: { ombro: 120, cotovelo: -70, punho: 0 } };
    const m = pontosDaPose(pose).bracoProx;
    const [a1] = ik2(m.base, m.ponta, L.braco, L.antebraco, sinalDobra(m));
    perto(
      [m.base[0] + L.braco * direcao(a1)[0], m.base[1] + L.braco * direcao(a1)[1]],
      m.meio,
      1e-6,
    );
  });
  it('alvo fora de alcance é aproximado sem NaN', () => {
    const [a1, a2] = ik2([0, 0], [500, 0], 30, 27, 1);
    expect(Number.isFinite(a1) && Number.isFinite(a2)).toBe(true);
  });
});

describe('interpolação', () => {
  it('normaliza ângulos e interpola pelo caminho mais curto', () => {
    expect(normalizar(190)).toBe(-170);
    const a = { ...EM_PE, tronco: 170 };
    const b = { ...EM_PE, tronco: -170 };
    expect(normalizar(lerpPose(a, b, 0.5).tronco)).toBeCloseTo(180);
  });
  it('easing suave: 0→0, 1→1, simétrico, derivada nula nas pontas', () => {
    expect(suavizar(0)).toBe(0);
    expect(suavizar(1)).toBeCloseTo(1);
    expect(suavizar(0.5)).toBeCloseTo(0.5);
    expect(suavizar(0.01)).toBeLessThan(0.001);
  });
  it('poses extremas são reproduzidas exatamente; efetor do trilho anda em linha reta', () => {
    for (const anim of Object.values(animacoes)) {
      const ini = anim.poses[0]!;
      const fim = anim.poses[anim.poses.length - 1]!;
      for (const e of anim.trilhos) {
        const a = posicaoEfetor(ini, e);
        const b = posicaoEfetor(fim, e);
        perto(posicaoEfetor(poseNoProgresso(anim, 0), e), a, 1e-6);
        perto(posicaoEfetor(poseNoProgresso(anim, 1), e), b, 1e-6);
        for (const u of [0.2, 0.5, 0.8]) {
          const p = posicaoEfetor(poseNoProgresso(anim, u), e);
          perto(p, [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], 1e-6);
        }
      }
    }
  });
});

describe('linha do tempo', () => {
  it('ciclo padrão de 4 s: 1,2 concêntrica, 0,3 pausa, 2 excêntrica, 0,5 pausa', () => {
    expect(duracaoCiclo(TEMPOS_PADRAO)).toBeCloseTo(4);
    expect(estadoNoTempo(TEMPOS_PADRAO, 0.6).fase).toBe('concentrica');
    expect(estadoNoTempo(TEMPOS_PADRAO, 1.3).fase).toBe('pausaFim');
    expect(estadoNoTempo(TEMPOS_PADRAO, 2.5).fase).toBe('excentrica');
    expect(estadoNoTempo(TEMPOS_PADRAO, 3.7).fase).toBe('pausaInicio');
    expect(estadoNoTempo(TEMPOS_PADRAO, 4.6).fase).toBe('concentrica'); // loop
  });
  it('progresso contínuo nas transições e pulso só na concêntrica', () => {
    expect(estadoNoTempo(TEMPOS_PADRAO, 1.2).u).toBeCloseTo(1);
    expect(estadoNoTempo(TEMPOS_PADRAO, 3.5 - 1e-9).u).toBeCloseTo(0, 5);
    expect(estadoNoTempo(TEMPOS_PADRAO, 0.6).pulso).toBeCloseTo(1);
    expect(estadoNoTempo(TEMPOS_PADRAO, 2.5).pulso).toBeLessThan(0.5);
  });
});

describe('animações dos exercícios (JSON)', () => {
  it.each(Object.keys(animacoes))('%s: biomecânica coerente', (id) => {
    expect(verificarAnimacao(animacoes[id]!, 80)).toEqual([]);
  });
  it('todo exercício do catálogo tem animação; setaLado em todas; vista frontal declarada', async () => {
    const { exercicios } = await import('../../data');
    expect(Object.keys(animacoes).sort()).toEqual(exercicios.map((e) => e.id).sort());
    for (const a of Object.values(animacoes)) expect([1, -1]).toContain(a.setaLado);
    const frontais = Object.values(animacoes)
      .filter((a) => a.vista === 'frontal')
      .map((a) => a.id);
    for (const id of [
      'cadeira-abdutora',
      'cadeira-adutora',
      'elevacao-lateral-maquina',
      'voador-peck-deck',
    ])
      expect(frontais).toContain(id);
  });
  it('coluna móvel e inclinação do tronco só com justificativa', () => {
    for (const a of Object.values(animacoes)) {
      if (a.colunaMovel) expect(a.colunaMovel.justificativa.length, a.id).toBeGreaterThan(40);
      if (a.troncoInclina) expect(a.troncoInclina.justificativa.length, a.id).toBeGreaterThan(40);
    }
    expect(
      Object.values(animacoes)
        .filter((a) => a.colunaMovel)
        .map((a) => a.id)
        .sort(),
    ).toEqual(['abdominal-maquina', 'abdominal-solo']);
  });
  it('panturrilha (sentado e em pé): a ponta do pé fica fixa na plataforma (±1,5)', () => {
    for (const id of ['panturrilha-sentado', 'panturrilha-em-pe']) {
      const a = animacoes[id]!;
      const bola = (u: number): Vec => {
        const m = pontosDaPose(poseNoProgresso(a, u)).pernaProx;
        const ang = (m.abs[2] * Math.PI) / 180;
        return [
          m.ponta[0] + 14 * Math.cos(ang) - 4.6 * Math.sin(ang),
          m.ponta[1] + 14 * Math.sin(ang) + 4.6 * Math.cos(ang),
        ];
      };
      const b0 = bola(0);
      for (let i = 0; i <= 80; i++) expect(distancia(bola(i / 80), b0), id).toBeLessThan(1.5);
    }
  });
  it('leg press: encosto ~25° do horizontal, trilho a 45°, dorsiflexão até 22°', () => {
    const a = animacoes['leg-press-45']!;
    const ini = a.poses[0]!;
    const fim = a.poses[a.poses.length - 1]!;
    expect(180 + ini.tronco).toBeGreaterThanOrEqual(24);
    const pi = posicaoEfetor(ini, 'peProx');
    const pf = posicaoEfetor(fim, 'peProx');
    expect(Math.atan2(pf[1] - pi[1], pf[0] - pi[0]) * (180 / Math.PI)).toBeCloseTo(-45, 0);
    for (let i = 0; i <= 80; i++)
      expect(poseNoProgresso(a, i / 80).pernaProx.tornozelo).toBeGreaterThanOrEqual(-112);
  });
  it('mãos e pés presos (flexão, barra fixa, agachamento): o efetor não sai do lugar', () => {
    for (const [id, efs] of [
      ['flexao-de-bracos', ['maoProx', 'peProx']],
      ['barra-fixa', ['maoProx']],
      ['agachamento-goblet', ['peProx']],
    ] as const) {
      const a = animacoes[id]!;
      for (const e of efs) {
        const p0 = posicaoEfetor(a.poses[0]!, e);
        for (let i = 0; i <= 40; i++)
          expect(
            distancia(posicaoEfetor(poseNoProgresso(a, i / 40), e), p0),
            `${id} ${e}`,
          ).toBeLessThan(0.02);
      }
    }
  });
  it('leg press: joelho entre 75° e 95° embaixo, sem travar em cima', () => {
    const a = animacoes['leg-press-45']!;
    expect(a.poses[0]!.pernaProx.joelho).toBeGreaterThanOrEqual(75);
    expect(a.poses[0]!.pernaProx.joelho).toBeLessThanOrEqual(95);
    expect(a.poses[a.poses.length - 1]!.pernaProx.joelho).toBeGreaterThanOrEqual(10);
  });
  it('supino e puxada: cotovelo nunca trava (≥ 10° de flexão)', () => {
    for (const id of [
      'supino-maquina',
      'puxada-frontal',
      'desenvolvimento-maquina',
      'remada-sentada-maquina',
      'remada-baixa-polia',
      'triceps-polia-corda',
      'rosca-polia-baixa',
      'rosca-biceps-maquina',
    ]) {
      for (let i = 0; i <= 20; i++) {
        expect(poseNoProgresso(animacoes[id]!, i / 20).bracoProx.cotovelo).toBeLessThanOrEqual(-10);
      }
    }
  });
});

describe('índice de animações', () => {
  it('IDS_ANIMADOS bate com os JSON carregados e todos são exercícios existentes', async () => {
    const { IDS_ANIMADOS } = await import('../../data/animacoes/ids');
    const { exercicio } = await import('../../data');
    expect([...IDS_ANIMADOS].sort()).toEqual(Object.keys(animacoes).sort());
    for (const id of IDS_ANIMADOS) expect(exercicio(id)).toBeDefined();
  });
});
