import { COMPRIMENTOS as L } from './rig';
import type { Braco, Efetor, Perna, Pose, Projecao, Vec, Vista } from './tipos';

const RAD = Math.PI / 180;

export function direcao(grausAbs: number): Vec {
  return [Math.cos(grausAbs * RAD), Math.sin(grausAbs * RAD)];
}

export function somar(a: Vec, b: Vec, escala = 1): Vec {
  return [a[0] + b[0] * escala, a[1] + b[1] * escala];
}

export function distancia(a: Vec, b: Vec): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

export function anguloDe(a: Vec, b: Vec): number {
  return Math.atan2(b[1] - a[1], b[0] - a[0]) / RAD;
}

/** Normaliza para (-180, 180]. */
export function normalizar(g: number): number {
  let x = ((g % 360) + 360) % 360;
  if (x > 180) x -= 360;
  return x;
}

export interface PontosMembro {
  base: Vec;
  meio: Vec; // cotovelo / joelho
  ponta: Vec; // punho / tornozelo
  extremidade: Vec; // ponta da mão / ponta do pé
  /** Ângulos absolutos de cada segmento (antes da projeção). */
  abs: [number, number, number];
  proj: Projecao;
  /** -1 no lado espelhado da vista frontal. */
  espelho: 1 | -1;
}

export interface Pontos {
  quadril: Vec;
  ombro: Vec;
  cabeca: Vec;
  bracoProx: PontosMembro;
  bracoDist: PontosMembro;
  pernaProx: PontosMembro;
  pernaDist: PontosMembro;
}

const SEM_PROJ: Projecao = [1, 1, 1];

function membro(
  base: Vec,
  absBase: number,
  ang: [number, number, number],
  comp: [number, number, number],
  proj: Projecao,
  espelho: 1 | -1,
): PontosMembro {
  const a1 = absBase + espelho * ang[0];
  const a2 = a1 + espelho * ang[1];
  const a3 = a2 + espelho * ang[2];
  const meio = somar(base, direcao(a1), comp[0] * proj[0]);
  const ponta = somar(meio, direcao(a2), comp[1] * proj[1]);
  return {
    base,
    meio,
    ponta,
    extremidade: somar(ponta, direcao(a3), comp[2] * proj[2]),
    abs: [a1, a2, a3],
    proj,
    espelho,
  };
}

const braco = (ombro: Vec, t: number, b: Braco, esp: 1 | -1) =>
  membro(
    ombro,
    t,
    [b.ombro, b.cotovelo, b.punho],
    [L.braco, L.antebraco, L.mao],
    b.proj ?? SEM_PROJ,
    esp,
  );
const perna = (quadril: Vec, t: number, p: Perna, esp: 1 | -1) =>
  membro(
    quadril,
    t,
    [p.quadril, p.joelho, p.tornozelo],
    [L.coxa, L.canela, L.pe],
    p.proj ?? SEM_PROJ,
    esp,
  );

/**
 * Cinemática direta: posição de cada articulação no palco.
 * Na vista frontal, os membros "Prox" ficam à direita da tela e os "Dist" são espelhados.
 */
export function pontosDaPose(p: Pose, vista: Vista = 'lateral'): Pontos {
  const quadril = p.raiz;
  const ombro = somar(quadril, direcao(p.tronco), L.tronco);
  const cabeca = somar(ombro, direcao(p.tronco + p.cabeca), L.pescoco + L.raioCabeca);
  if (vista === 'lateral') {
    return {
      quadril,
      ombro,
      cabeca,
      bracoProx: braco(ombro, p.tronco, p.bracoProx, 1),
      bracoDist: braco(ombro, p.tronco, p.bracoDist, 1),
      pernaProx: perna(quadril, p.tronco, p.pernaProx, 1),
      pernaDist: perna(quadril, p.tronco, p.pernaDist, 1),
    };
  }
  const lado = direcao(p.tronco + 90);
  return {
    quadril,
    ombro,
    cabeca,
    bracoProx: braco(somar(ombro, lado, L.meioOmbro), p.tronco, p.bracoProx, 1),
    bracoDist: braco(somar(ombro, lado, -L.meioOmbro), p.tronco, p.bracoDist, -1),
    pernaProx: perna(somar(quadril, lado, L.meioQuadril), p.tronco, p.pernaProx, 1),
    pernaDist: perna(somar(quadril, lado, -L.meioQuadril), p.tronco, p.pernaDist, -1),
  };
}

const MEMBRO_DO_EFETOR = {
  maoProx: 'bracoProx',
  maoDist: 'bracoDist',
  peProx: 'pernaProx',
  peDist: 'pernaDist',
} as const;

export function membroDoEfetor(
  e: Efetor,
): keyof Pick<Pontos, 'bracoProx' | 'bracoDist' | 'pernaProx' | 'pernaDist'> {
  return MEMBRO_DO_EFETOR[e];
}

/** Posição do efetor: punho (mãos) ou tornozelo (pés). */
export function posicaoEfetor(p: Pose, e: Efetor, vista: Vista = 'lateral'): Vec {
  return pontosDaPose(p, vista)[membroDoEfetor(e)].ponta;
}

/**
 * Ponto preso ao segmento distal do membro do efetor (antebraço ou canela):
 * `ao` unidades além do punho/tornozelo, na direção do segmento, e `perp` unidades na normal
 * (direção do segmento girada +90°). Acompanha a rotação do segmento (ex.: rolo da extensora).
 */
export function pontoAncorado(pts: Pontos, e: Efetor, ao = 0, perp = 0): Vec {
  const m = pts[membroDoEfetor(e)];
  const dx = m.ponta[0] - m.meio[0];
  const dy = m.ponta[1] - m.meio[1];
  const n = Math.hypot(dx, dy) || 1;
  const u: Vec = [dx / n, dy / n];
  return [m.ponta[0] + u[0] * ao - u[1] * perp, m.ponta[1] + u[1] * ao + u[0] * perp];
}

/**
 * Sinal da dobra (cotovelo/joelho) de um membro, na convenção de `ik2`:
 * `ik2(base, ponta, l1, l2, sinalDobra(m))` reproduz o mesmo ponto médio.
 */
export function sinalDobra(m: PontosMembro): 1 | -1 {
  const [bx, by] = m.base;
  const cruz = (m.ponta[0] - bx) * (m.meio[1] - by) - (m.ponta[1] - by) * (m.meio[0] - bx);
  return cruz >= 0 ? -1 : 1;
}

/**
 * Cinemática inversa de dois ossos. Devolve os ângulos ABSOLUTOS dos dois segmentos que levam
 * `base` até `alvo`, com a dobra no lado `sinal`. Alvo fora de alcance é aproximado.
 */
export function ik2(base: Vec, alvo: Vec, l1: number, l2: number, sinal: 1 | -1): [number, number] {
  const d = Math.min(Math.max(distancia(base, alvo), Math.abs(l1 - l2) + 1e-6), l1 + l2 - 1e-6);
  const a = Math.atan2(alvo[1] - base[1], alvo[0] - base[0]);
  const cosA = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d);
  const alfa = Math.acos(Math.min(1, Math.max(-1, cosA)));
  const a1 = a - sinal * alfa;
  const meio: Vec = [base[0] + l1 * Math.cos(a1), base[1] + l1 * Math.sin(a1)];
  const a2 = Math.atan2(alvo[1] - meio[1], alvo[0] - meio[0]);
  return [a1 / RAD, a2 / RAD];
}

export type { Braco, Perna };
