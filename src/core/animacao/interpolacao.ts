import { COMPRIMENTOS as L } from './rig';
import { ik2, membroDoEfetor, normalizar, pontosDaPose, sinalDobra } from './cinematica';
import type { AnimacaoExercicio, Braco, Efetor, Perna, Pose, Projecao, Vec } from './tipos';

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Interpola ângulos pelo caminho mais curto. */
const lerpAng = (a: number, b: number, t: number) => a + normalizar(b - a) * t;
const lerpVec = (a: Vec, b: Vec, t: number): Vec => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/** Easing suave (seno), simétrico, derivada zero nas pontas. */
export function suavizar(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return 0.5 - 0.5 * Math.cos(Math.PI * x);
}

function lerpProj(
  a: Projecao | undefined,
  b: Projecao | undefined,
  t: number,
): Projecao | undefined {
  if (!a && !b) return undefined;
  const x = a ?? [1, 1, 1];
  const y = b ?? [1, 1, 1];
  return [lerp(x[0], y[0], t), lerp(x[1], y[1], t), lerp(x[2], y[2], t)];
}

function lerpBraco(a: Braco, b: Braco, t: number): Braco {
  const proj = lerpProj(a.proj, b.proj, t);
  return {
    ombro: lerpAng(a.ombro, b.ombro, t),
    cotovelo: lerpAng(a.cotovelo, b.cotovelo, t),
    punho: lerpAng(a.punho, b.punho, t),
    ...(proj ? { proj } : {}),
  };
}
function lerpPerna(a: Perna, b: Perna, t: number): Perna {
  const proj = lerpProj(a.proj, b.proj, t);
  return {
    quadril: lerpAng(a.quadril, b.quadril, t),
    joelho: lerpAng(a.joelho, b.joelho, t),
    tornozelo: lerpAng(a.tornozelo, b.tornozelo, t),
    ...(proj ? { proj } : {}),
  };
}

/** Interpolação direta de ângulos entre duas poses. */
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return {
    raiz: lerpVec(a.raiz, b.raiz, t),
    tronco: lerpAng(a.tronco, b.tronco, t),
    cabeca: lerpAng(a.cabeca, b.cabeca, t),
    bracoProx: lerpBraco(a.bracoProx, b.bracoProx, t),
    bracoDist: lerpBraco(a.bracoDist, b.bracoDist, t),
    pernaProx: lerpPerna(a.pernaProx, b.pernaProx, t),
    pernaDist: lerpPerna(a.pernaDist, b.pernaDist, t),
  };
}

/**
 * Ajusta a pose para que o efetor fique sobre a reta entre `ini` e `fim` (fração `t`),
 * mantendo a orientação da mão/pé interpolada. Nas pontas reproduz exatamente as poses de origem.
 */
function aplicarTrilho(p: Pose, e: Efetor, ini: Pose, fim: Pose, t: number): Pose {
  const chave = membroDoEfetor(e);
  const pi = pontosDaPose(ini)[chave];
  const pf = pontosDaPose(fim)[chave];
  const alvo = lerpVec(pi.ponta, pf.ponta, t);
  const absExtremidade = lerpAng(pi.abs[2], pf.abs[2], t);
  const atual = pontosDaPose(p)[chave];
  const ehBraco = chave.startsWith('braco');
  const [l1, l2] = ehBraco ? [L.braco, L.antebraco] : [L.coxa, L.canela];
  const [a1, a2] = ik2(atual.base, alvo, l1, l2, sinalDobra(pi));
  const r1 = normalizar(a1 - p.tronco);
  const r2 = normalizar(a2 - a1);
  const r3 = normalizar(absExtremidade - a2);
  return ehBraco
    ? { ...p, [chave]: { ombro: r1, cotovelo: r2, punho: r3 } }
    : { ...p, [chave]: { quadril: r1, joelho: r2, tornozelo: r3 } };
}

/**
 * Pose no progresso `u` (0 = primeira pose, 1 = última) ao longo da sequência de poses,
 * com os efetores dos trilhos em linha reta entre a primeira e a última pose.
 * Trilhos valem só na vista lateral, sem projeção (validado em `verificarAnimacao`).
 */
export function poseNoProgresso(
  anim: Pick<AnimacaoExercicio, 'poses' | 'trilhos'>,
  u: number,
): Pose {
  const { poses } = anim;
  const n = poses.length;
  const x = Math.min(1, Math.max(0, u)) * (n - 1);
  const k = Math.min(n - 2, Math.floor(x));
  let p = lerpPose(poses[k]!, poses[k + 1]!, x - k);
  const ini = poses[0]!;
  const fim = poses[n - 1]!;
  for (const e of anim.trilhos) p = aplicarTrilho(p, e, ini, fim, Math.min(1, Math.max(0, u)));
  return p;
}
