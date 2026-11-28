import { COMPRIMENTOS, LIMITES, PALCO } from './rig';
import { distancia, membroDoEfetor, pontosDaPose } from './cinematica';
import { poseNoProgresso } from './interpolacao';
import type { AnimacaoExercicio, Pose, PontoRig, Vec } from './tipos';

export function pontosNomeados(p: Pose): Record<PontoRig, Vec> {
  const k = pontosDaPose(p);
  return {
    quadril: k.quadril,
    ombro: k.ombro,
    cabeca: k.cabeca,
    cotoveloProx: k.bracoProx.meio,
    cotoveloDist: k.bracoDist.meio,
    maoProx: k.bracoProx.ponta,
    maoDist: k.bracoDist.ponta,
    joelhoProx: k.pernaProx.meio,
    joelhoDist: k.pernaDist.meio,
    tornozeloProx: k.pernaProx.ponta,
    tornozeloDist: k.pernaDist.ponta,
  };
}

/** Ângulo dentro da faixa [min, max], considerando voltas de 360°. */
function dentro(g: number, [min, max]: readonly [number, number]): boolean {
  const x = ((((g - min) % 360) + 360) % 360) + min;
  return x <= max + 1e-6;
}

function distPontoSegmento(p: Vec, a: Vec, b: Vec): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.max(
    0,
    Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)),
  );
  return distancia(p, [a[0] + t * dx, a[1] + t * dy]);
}

/**
 * Verifica a animação em `amostras` pontos do movimento. Devolve a lista de problemas
 * (vazia = biomecânica coerente dentro das regras do rig).
 */
export function verificarAnimacao(anim: AnimacaoExercicio, amostras = 60): string[] {
  const erros = new Set<string>();
  const ini = anim.poses[0]!;
  const troncoIni = ini.tronco;
  for (const p of anim.poses) {
    if (Math.abs(p.tronco - troncoIni) > 5)
      erros.add('coluna: tronco varia mais de 5° entre as poses');
    if (Math.abs(p.cabeca) > 15) erros.add('coluna: cabeça fora do neutro (±15°)');
  }
  const efetoresIni = anim.trilhos.map((e) => pontosDaPose(ini)[membroDoEfetor(e)].ponta);

  for (let i = 0; i <= amostras; i++) {
    const u = i / amostras;
    const p = poseNoProgresso(anim, u);
    const pts = pontosNomeados(p);
    const ctx = `${anim.id} u=${u.toFixed(2)}`;

    const membros = [
      ['bracoProx', 'ombro', 'cotovelo', 'punho'],
      ['bracoDist', 'ombro', 'cotovelo', 'punho'],
      ['pernaProx', 'quadril', 'joelho', 'tornozelo'],
      ['pernaDist', 'quadril', 'joelho', 'tornozelo'],
    ] as const;
    for (const [m, ...juntas] of membros) {
      const seg = p[m] as unknown as Record<string, number>;
      for (const j of juntas) {
        if (!dentro(seg[j]!, LIMITES[j]))
          erros.add(`${ctx}: ${m}.${j}=${seg[j]!.toFixed(1)} fora de ${LIMITES[j].join('..')}`);
      }
    }
    if (!dentro(p.cabeca, LIMITES.cabeca)) erros.add(`${ctx}: cabeça fora do limite`);

    for (const [nome, pt] of Object.entries(pts)) {
      if (pt[1] > PALCO.piso + 0.5) erros.add(`${ctx}: ${nome} abaixo do piso`);
    }
    for (const mao of [pts.maoProx, pts.maoDist]) {
      if (distancia(mao, pts.cabeca) < COMPRIMENTOS.raioCabeca + 3)
        erros.add(`${ctx}: mão atravessa a cabeça`);
    }
    for (const joelho of [pts.joelhoProx, pts.joelhoDist]) {
      if (distPontoSegmento(joelho, pts.quadril, pts.ombro) < 12)
        erros.add(`${ctx}: joelho bate no tronco`);
    }

    // Colisores: semiplanos proibidos (podem acompanhar um efetor).
    for (const c of anim.colisores ?? []) {
      let { a, b } = c;
      const seg = (c as { segue?: string }).segue;
      const idx = seg ? anim.trilhos.indexOf(seg as never) : -1;
      if (idx >= 0) {
        const atual = pontosDaPose(p)[membroDoEfetor(anim.trilhos[idx]!)].ponta;
        const d: Vec = [atual[0] - efetoresIni[idx]![0], atual[1] - efetoresIni[idx]![1]];
        a = [a[0] + d[0], a[1] + d[1]];
        b = [b[0] + d[0], b[1] + d[1]];
      }
      const comp = distancia(a, b);
      for (const nome of c.pontos ?? (Object.keys(pts) as PontoRig[])) {
        const q = pts[nome];
        const cruz = ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / comp;
        if (cruz * c.ladoProibido > -(c.folga ?? 0))
          erros.add(`${ctx}: ${nome} atravessa ${c.nome}`);
      }
    }
  }
  return [...erros];
}
