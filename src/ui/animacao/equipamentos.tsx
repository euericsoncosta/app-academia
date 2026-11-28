import type { Vec } from '../../core/animacao';
import { COR } from './formas';

/**
 * Peças de equipamento em SVG. Coordenadas do palco (240×180, piso em y=164).
 * Partes móveis se registram com `mover` e são atualizadas pelo animador a cada quadro:
 * - `transladar`: acompanha o deslocamento do efetor (mão/pé)
 * - `cabo`: linha da `origem` até a posição atual do efetor
 * - `pilha`: sobe conforme o cabo encurta/alonga (ou proporcional ao deslocamento)
 */
export type Movimento =
  | { tipo: 'transladar' }
  | { tipo: 'cabo'; origem: Vec; desloc?: Vec }
  | { tipo: 'pilha'; origem?: Vec; fator: number }
  | { tipo: 'caboPilha'; topo: Vec; origem?: Vec; fator: number };

export type Mover = (m: Movimento) => (el: SVGElement | null) => void;

export interface PecaProps {
  x: number;
  y: number;
  params?: Record<string, number>;
  mover: Mover;
}

const RAD = Math.PI / 180;
const dir = (g: number): Vec => [Math.cos(g * RAD), Math.sin(g * RAD)];
const mais = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k];
const pts = (...p: Vec[]) => p.map((v) => v.map((n) => n.toFixed(1)).join(',')).join(' ');

const Piso = () => (
  <line x1="4" y1="164" x2="236" y2="164" stroke={COR.piso} strokeWidth="2" strokeLinecap="round" />
);

const Estofado = ({ a, b, l = 9 }: { a: Vec; b: Vec; l?: number }) => (
  <line
    x1={a[0]}
    y1={a[1]}
    x2={b[0]}
    y2={b[1]}
    stroke={COR.estofado}
    strokeWidth={l}
    strokeLinecap="round"
  />
);

const Barra = ({ a, b, l = 3 }: { a: Vec; b: Vec; l?: number }) => (
  <line
    x1={a[0]}
    y1={a[1]}
    x2={b[0]}
    y2={b[1]}
    stroke={COR.estrutura}
    strokeWidth={l}
    strokeLinecap="round"
  />
);

/** Pilha de anilhas com guias; `topoY` = y da primeira placa. Placas de cima sobem. */
function Pilha({
  x,
  topoY,
  largura = 16,
  mover,
  mov,
}: {
  x: number;
  topoY: number;
  largura?: number;
  mover: Mover;
  mov: Movimento;
}) {
  const placas = (n: number, y0: number) =>
    Array.from({ length: n }, (_, i) => (
      <rect
        key={i}
        x={x - largura / 2}
        y={y0 + i * 5}
        width={largura}
        height="4.2"
        rx="1"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="0.6"
      />
    ));
  return (
    <g>
      <Barra a={[x - largura / 2 - 2, topoY - 50]} b={[x - largura / 2 - 2, 162]} l={1.4} />
      <Barra a={[x + largura / 2 + 2, topoY - 50]} b={[x + largura / 2 + 2, 162]} l={1.4} />
      {placas(4, 164 - 4 * 5)}
      <g ref={mover(mov)}>{placas(Math.round((164 - 20 - topoY) / 5), topoY)}</g>
    </g>
  );
}

/* ---------------- Leg press ---------------- */

/** Encosto reclinado, assento, pegadas laterais e trilho do carro. (x,y) = quadril. */
export function LegPressBase({ x, y }: PecaProps) {
  const H: Vec = [x, y];
  const costas = dir(-170 - 90); // lado -y do tronco (para baixo)
  const eixo = dir(-170);
  const ini = mais(mais(H, costas, 14), eixo, -8);
  const fim = mais(ini, eixo, 95);
  const r = dir(-39);
  const n = dir(51);
  const pe0: Vec = [124.08, 73.13];
  const t0 = mais(mais(pe0, n, 34), r, -30);
  const t1 = mais(t0, r, 105);
  return (
    <g>
      <Piso />
      <Barra a={[30, 137]} b={[30, 164]} l={4} />
      <Barra a={[88, 148]} b={[88, 164]} l={4} />
      <Barra a={[t0[0], t0[1]]} b={[t0[0], 164]} l={4} />
      <Barra a={[t1[0], t1[1]]} b={[t1[0], 164]} l={4} />
      <Barra a={t0} b={t1} l={3.2} />
      <Estofado a={ini} b={fim} l={9} />
      <circle cx={x + 4} cy={y + 3} r="3" fill="none" stroke={COR.estrutura} strokeWidth="2" />
    </g>
  );
}

/** Plataforma + carro com anilhas, perpendicular ao trilho. (x,y) = tornozelo inicial. */
export function LegPressCarro({ x, y, params, mover }: PecaProps) {
  const r = dir(params?.angulo ?? -39);
  const f = dir(params?.pe ?? -129.1);
  const P = mais([x, y], r, 7.5);
  const a = mais(P, f, -9);
  const b = mais(P, f, 27);
  const roda = mais(mais([x, y], dir(51), 34), r, 7.5);
  return (
    <g ref={mover({ tipo: 'transladar' })}>
      <polygon points={pts(a, b, mais(b, r, 12), mais(a, r, 12))} fill={COR.estofado} />
      <Barra a={mais(a, r, 6)} b={roda} l={3} />
      <circle cx={roda[0]} cy={roda[1]} r="3" fill={COR.estrutura} />
      <circle
        cx={mais(mais(P, f, 9), r, 19)[0]}
        cy={mais(mais(P, f, 9), r, 19)[1]}
        r="12"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="1.2"
      />
      <circle
        cx={mais(mais(P, f, 9), r, 19)[0]}
        cy={mais(mais(P, f, 9), r, 19)[1]}
        r="2.4"
        fill={COR.estrutura}
      />
      <Barra a={a} b={b} l={3.6} />
    </g>
  );
}

/* ---------------- Supino na máquina ---------------- */

/** Assento, encosto, coluna, alavanca superior e pilha. (x,y) = quadril. */
export function SupinoMaquina({ x, y, params }: PecaProps) {
  const T = params?.tronco ?? -98;
  const costas = dir(T - 90);
  const eixo = dir(T);
  const ini = mais(mais([x, y], costas, 14), eixo, -6);
  const fim = mais(ini, eixo, 72);
  return (
    <g>
      <Piso />
      <Barra a={[34, 164]} b={[34, 14]} l={4} />
      <Barra a={[34, 14]} b={[106, 14]} l={4} />
      <Barra a={[34, 92]} b={[50, 92]} l={3} />
      <Barra a={[74, 134]} b={[74, 164]} l={4} />
      <Barra a={[60, 164]} b={[90, 164]} l={4} />
      <Estofado a={ini} b={fim} />
      <Estofado a={[50, 129.5]} b={[96, 129.5]} />
    </g>
  );
}

/** Pegada na ponta de uma alavanca presa no pivô superior; a pilha sobe ao empurrar. */
export function PegadaAlavanca({ x: x0, y: y0, params, mover }: PecaProps) {
  let x = x0;
  let y = y0;
  const pivo: Vec = [params?.pivoX ?? 104, params?.pivoY ?? 20];
  const m: Vec = [params?.maoX ?? 0, params?.maoY ?? 0];
  x += m[0];
  y += m[1];
  return (
    <g>
      <Pilha x={18} topoY={112} mover={mover} mov={{ tipo: 'pilha', fator: 0.6 }} />
      <line
        ref={mover({ tipo: 'caboPilha', topo: [18, 112], fator: 0.6 })}
        x1="18"
        y1="16"
        x2="18"
        y2="112"
        stroke={COR.estrutura}
        strokeWidth="1"
      />
      <line
        ref={mover({ tipo: 'cabo', origem: pivo })}
        x1={pivo[0]}
        y1={pivo[1]}
        x2={x}
        y2={y}
        stroke={COR.estrutura}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle
        cx={pivo[0]}
        cy={pivo[1]}
        r="4"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="1.5"
      />
      <g ref={mover({ tipo: 'transladar' })}>
        <rect x={x - 2.6} y={y - 8} width="5.2" height="16" rx="2.6" fill={COR.estrutura} />
      </g>
    </g>
  );
}

/* ---------------- Puxada frontal ---------------- */

/** Banco, rolo das coxas, coluna e polias. (x,y) = quadril. */
export function PuxadorBase({ x }: PecaProps) {
  return (
    <g>
      <Piso />
      <Barra a={[170, 164]} b={[170, 5]} l={4} />
      <Barra a={[98, 5]} b={[196, 5]} l={4} />
      <Barra a={[x - 1, 142]} b={[x - 1, 164]} l={4} />
      <Barra a={[x - 16, 164]} b={[x + 14, 164]} l={4} />
      <Barra a={[x + 2, 152]} b={[170, 152]} l={3} />
      <Estofado a={[x - 22, 137.5]} b={[x + 22, 137.5]} />
      <Barra a={[x + 41, 104]} b={[170, 104]} l={3} />
      <circle cx="190" cy="8" r="4" fill={COR.estofado} stroke={COR.estrutura} strokeWidth="1.5" />
    </g>
  );
}

/** Barra presa ao cabo; a pilha sobe quando o cabo é puxado. (x,y) = mão inicial. */
export function PuxadorBarra({ x: x0, y: y0, params, mover }: PecaProps) {
  let x = x0;
  let y = y0;
  const polia: Vec = [params?.poliaX ?? 102, params?.poliaY ?? 10];
  const m: Vec = [params?.maoX ?? 0, params?.maoY ?? 0];
  x += m[0];
  y += m[1];
  return (
    <g>
      <Pilha x={190} topoY={110} mover={mover} mov={{ tipo: 'pilha', origem: polia, fator: 1 }} />
      <line
        ref={mover({ tipo: 'caboPilha', topo: [190, 110], origem: polia, fator: 1 })}
        x1="190"
        y1="15"
        x2="190"
        y2="110"
        stroke={COR.estrutura}
        strokeWidth="1"
      />
      <line
        ref={mover({ tipo: 'cabo', origem: polia })}
        x1={polia[0]}
        y1={polia[1]}
        x2={x}
        y2={y}
        stroke={COR.estrutura}
        strokeWidth="1.2"
      />
      <circle
        cx={polia[0]}
        cy={polia[1]}
        r="4"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="1.5"
      />
      <g ref={mover({ tipo: 'transladar' })}>
        <path
          d={`M${x - 9},${y + 4} L${x - 4},${y} L${x + 4},${y} L${x + 9},${y + 4}`}
          fill="none"
          stroke={COR.estrutura}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}

/** Rolo que trava as coxas (desenhado na frente do personagem). */
export function RoloCoxa({ x, y }: PecaProps) {
  return (
    <circle cx={x} cy={y} r="6.5" fill={COR.estofado} stroke={COR.estrutura} strokeWidth="1" />
  );
}
