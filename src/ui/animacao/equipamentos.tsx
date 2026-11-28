import type { Efetor, PecaEquipamento, Vec } from '../../core/animacao';
import { COR } from './formas';

/**
 * Primitivas de equipamento em SVG, reutilizáveis entre exercícios (coordenadas do palco).
 * Partes móveis se registram com `mover` e o animador as atualiza a cada quadro a partir da
 * âncora (ponto preso ao antebraço/canela do efetor que a peça `segue`):
 * - `transladar`: acompanha o deslocamento da âncora
 * - `cabo`: linha de uma origem fixa até a âncora
 * - `pilha` / `caboPilha`: placas sobem conforme o cabo alonga (ou o deslocamento)
 */
export type Movimento =
  | { tipo: 'transladar' }
  | { tipo: 'cabo'; origem: Vec }
  | { tipo: 'pilha'; origem?: Vec; fator: number }
  | { tipo: 'caboPilha'; topo: number; origem?: Vec; fator: number };

export type Mover = (m: Movimento) => (el: SVGElement | null) => void;

export interface PecaProps {
  peca: PecaEquipamento;
  /** Posição inicial da âncora (peças com `segue`). */
  a0: Vec;
  mover: Mover;
  /** Ângulo do segmento distal na pose inicial (para orientar pegadas). */
  segue?: Efetor;
}

const PISO = 164;
const RAD = Math.PI / 180;
const dir = (g: number): Vec => [Math.cos(g * RAD), Math.sin(g * RAD)];
const mais = (a: Vec, b: Vec, k = 1): Vec => [a[0] + b[0] * k, a[1] + b[1] * k];
const pts = (...p: Vec[]) => p.map((v) => v.map((n) => n.toFixed(1)).join(',')).join(' ');
const num = (p: PecaEquipamento, k: string, padrao: number) => p.params?.[k] ?? padrao;

export function Estrutura({ peca }: PecaProps) {
  return (
    <polyline
      points={pts(...(peca.pontos ?? []))}
      fill="none"
      stroke={COR.estrutura}
      strokeWidth={num(peca, 'l', 4)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function Estofado({ peca }: PecaProps) {
  return (
    <polyline
      points={pts(...(peca.pontos ?? []))}
      fill="none"
      stroke={COR.estofado}
      strokeWidth={num(peca, 'l', 9)}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

export function Disco({ peca }: PecaProps) {
  const metal = num(peca, 'estilo', 0) === 1;
  return (
    <circle
      cx={peca.x}
      cy={peca.y}
      r={num(peca, 'r', 4)}
      fill={COR.estofado}
      stroke={COR.estrutura}
      strokeWidth={metal ? 1.6 : 1}
    />
  );
}

/** Pilha de anilhas com guias e cabo até o topo; as placas de cima sobem. (x, y) = topo. */
export function Pilha({ peca, mover }: PecaProps) {
  const x = peca.x ?? 20;
  const topo = peca.y ?? 110;
  const fator = num(peca, 'fator', 0.5);
  const origem: Vec | undefined =
    peca.params?.ox !== undefined ? [peca.params.ox, peca.params.oy!] : undefined;
  const w = 16;
  const placas = (n: number, y0: number) =>
    Array.from({ length: n }, (_, i) => (
      <rect
        key={i}
        x={x - w / 2}
        y={y0 + i * 5}
        width={w}
        height="4.2"
        rx="1"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="0.6"
      />
    ));
  const fixas = 4;
  const moveis = Math.max(2, Math.round((PISO - fixas * 5 - topo) / 5));
  return (
    <g>
      <line
        x1={x - w / 2 - 2}
        y1={topo - 60}
        x2={x - w / 2 - 2}
        y2={PISO - 2}
        stroke={COR.estrutura}
        strokeWidth="1.4"
      />
      <line
        x1={x + w / 2 + 2}
        y1={topo - 60}
        x2={x + w / 2 + 2}
        y2={PISO - 2}
        stroke={COR.estrutura}
        strokeWidth="1.4"
      />
      <line
        ref={mover({ tipo: 'caboPilha', topo, origem, fator })}
        x1={x}
        y1={topo - 62}
        x2={x}
        y2={topo}
        stroke={COR.estrutura}
        strokeWidth="1"
      />
      {placas(fixas, PISO - fixas * 5)}
      <g ref={mover({ tipo: 'pilha', origem, fator })}>{placas(moveis, topo)}</g>
    </g>
  );
}

export function Cabo({ peca, a0, mover }: PecaProps) {
  const o: Vec = [num(peca, 'ox', 0), num(peca, 'oy', 0)];
  return (
    <line
      ref={mover({ tipo: 'cabo', origem: o })}
      x1={o[0]}
      y1={o[1]}
      x2={a0[0]}
      y2={a0[1]}
      stroke={COR.estrutura}
      strokeWidth="1.2"
    />
  );
}

export function Alavanca({ peca, a0, mover }: PecaProps) {
  const o: Vec = [num(peca, 'px', 0), num(peca, 'py', 0)];
  return (
    <>
      <line
        ref={mover({ tipo: 'cabo', origem: o })}
        x1={o[0]}
        y1={o[1]}
        x2={a0[0]}
        y2={a0[1]}
        stroke={COR.estrutura}
        strokeWidth={num(peca, 'l', 4)}
        strokeLinecap="round"
      />
      <circle
        cx={o[0]}
        cy={o[1]}
        r="3.4"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="1.4"
      />
    </>
  );
}

/** Pegadas e acessórios presos à âncora: 0 vertical, 1 horizontal, 2 corda, 3 triângulo,
 * 4 barra de puxada, 5 rolo, 6 almofada, 7 anilha, 8 barra reta, 9 halter de lado,
 * 10 barra livre (anilha vista de lado), 11 halter visto de frente. */
export function Pegada({ peca, a0, mover }: PecaProps) {
  const [x0, y0] = a0;
  const x = x0 + num(peca, 'dx', 0);
  const y = y0 + num(peca, 'dy', 0);
  const metal = { fill: COR.estrutura };
  const linha = {
    fill: 'none',
    stroke: COR.estrutura,
    strokeWidth: 2.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  let forma: React.ReactNode;
  switch (num(peca, 'tipo', 0)) {
    case 0:
      forma = <rect x={x - 2.6} y={y - 8} width="5.2" height="16" rx="2.6" {...metal} />;
      break;
    case 1:
      forma = <rect x={x - 8} y={y - 2.6} width="16" height="5.2" rx="2.6" {...metal} />;
      break;
    case 2:
      forma = (
        <g {...linha} strokeWidth={2.2}>
          <path
            d={`M${x},${y - 7} L${x},${y - 1} M${x},${y - 1} L${x - 3},${y + 7} M${x},${y - 1} L${x + 3},${y + 7}`}
          />
          <circle cx={x - 3} cy={y + 7.5} r="1.6" fill={COR.estrutura} />
          <circle cx={x + 3} cy={y + 7.5} r="1.6" fill={COR.estrutura} />
        </g>
      );
      break;
    case 3:
      forma = <path d={`M${x - 7},${y + 3} L${x},${y - 7} L${x + 7},${y + 3} Z`} {...linha} />;
      break;
    case 4:
      forma = (
        <path
          d={`M${x - 9},${y + 4} L${x - 4},${y} L${x + 4},${y} L${x + 9},${y + 4}`}
          {...linha}
        />
      );
      break;
    case 5:
      forma = (
        <circle
          cx={x}
          cy={y}
          r={num(peca, 'r', 6)}
          fill={COR.estofado}
          stroke={COR.estrutura}
          strokeWidth="1"
        />
      );
      break;
    case 6: {
      const h = num(peca, 'horizontal', 0) === 1;
      forma = h ? (
        <rect
          x={x - 12}
          y={y - 4}
          width="24"
          height="8"
          rx="4"
          fill={COR.estofado}
          stroke={COR.estrutura}
          strokeWidth="0.8"
        />
      ) : (
        <rect
          x={x - 4}
          y={y - 10}
          width="8"
          height="20"
          rx="4"
          fill={COR.estofado}
          stroke={COR.estrutura}
          strokeWidth="0.8"
        />
      );
      break;
    }
    case 7:
      forma = (
        <>
          <circle
            cx={x}
            cy={y}
            r="11"
            fill={COR.estofado}
            stroke={COR.estrutura}
            strokeWidth="1.2"
          />
          <circle cx={x} cy={y} r="2.4" fill={COR.estrutura} />
        </>
      );
      break;
    case 9:
      forma = (
        <>
          <rect x={x - 7} y={y - 1.2} width="14" height="2.4" rx="1.2" {...metal} />
          <rect
            x={x - 9}
            y={y - 4.5}
            width="4"
            height="9"
            rx="1.4"
            fill={COR.estofado}
            stroke={COR.estrutura}
            strokeWidth="1"
          />
          <rect
            x={x + 5}
            y={y - 4.5}
            width="4"
            height="9"
            rx="1.4"
            fill={COR.estofado}
            stroke={COR.estrutura}
            strokeWidth="1"
          />
        </>
      );
      break;
    case 10:
      forma = (
        <>
          <circle
            cx={x}
            cy={y}
            r="10"
            fill={COR.estofado}
            stroke={COR.estrutura}
            strokeWidth="1.4"
          />
          <circle cx={x} cy={y} r="2.2" fill={COR.estrutura} />
        </>
      );
      break;
    case 11:
      forma = (
        <circle
          cx={x}
          cy={y}
          r="4.6"
          fill={COR.estofado}
          stroke={COR.estrutura}
          strokeWidth="1.2"
        />
      );
      break;
    default:
      forma = <rect x={x - 3} y={y - 3} width="6" height="6" rx="1.5" {...metal} />;
  }
  return <g ref={mover({ tipo: 'transladar' })}>{forma}</g>;
}

/** Banco e encosto vistos de frente. (x, y) = centro do topo do assento; params.topo = topo do encosto. */
export function AssentoFrontal({ peca }: PecaProps) {
  const x = peca.x ?? 120;
  const y = peca.y ?? 125;
  const topo = num(peca, 'topo', 56);
  return (
    <g>
      <rect x={x - 21} y={topo} width="42" height={y - topo} rx="6" fill={COR.estofado} />
      <rect
        x={x - 27}
        y={y}
        width="54"
        height="9"
        rx="4.5"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="0.8"
      />
      <line
        x1={x}
        y1={y + 9}
        x2={x}
        y2={PISO}
        stroke={COR.estrutura}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <line
        x1={x - 24}
        y1={PISO}
        x2={x + 24}
        y2={PISO}
        stroke={COR.estrutura}
        strokeWidth="4"
        strokeLinecap="round"
      />
    </g>
  );
}

/**
 * Carrinho do leg press: plataforma perpendicular ao trilho, corpo do carrinho apoiado no trilho
 * com rodas e anilhas presas. Âncora = tornozelo; params.angulo = direção do trilho;
 * params.trilho = distância do tornozelo ao trilho.
 */
export function CarroTrilho({ peca, a0, mover }: PecaProps) {
  const ang = num(peca, 'angulo', -45);
  const r = dir(ang); // ao longo do trilho (sobe)
  const n = dir(ang + 90); // do pé para o trilho
  const f = dir(ang - 90); // ao longo da plataforma (para os dedos)
  const dist = num(peca, 'trilho', 30);
  const P = mais(a0, r, 7.5); // superfície da plataforma
  const R0 = mais(a0, n, dist);
  const q1 = mais(P, f, 24);
  const q2 = mais(q1, r, 12);
  const q4 = mais(mais(R0, r, 7.5), n, -4.5);
  const q3 = mais(q4, r, 16);
  const anilha = mais(mais(P, f, 4), r, 20);
  const roda1 = mais(mais(R0, r, 9.5), n, -1.6);
  const roda2 = mais(mais(R0, r, 21.5), n, -1.6);
  return (
    <g ref={mover({ tipo: 'transladar' })}>
      <polygon
        points={pts(mais(P, f, -10), q1, q2, q3, q4)}
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <circle
        cx={anilha[0]}
        cy={anilha[1]}
        r="12.5"
        fill={COR.estofado}
        stroke={COR.estrutura}
        strokeWidth="1.4"
      />
      <circle
        cx={anilha[0]}
        cy={anilha[1]}
        r="8"
        fill="none"
        stroke={COR.estrutura}
        strokeWidth="1"
      />
      <circle cx={anilha[0]} cy={anilha[1]} r="2.6" fill={COR.estrutura} />
      <circle cx={roda1[0]} cy={roda1[1]} r="2.8" fill={COR.estrutura} />
      <circle cx={roda2[0]} cy={roda2[1]} r="2.8" fill={COR.estrutura} />
      <line
        x1={mais(P, f, -12)[0]}
        y1={mais(P, f, -12)[1]}
        x2={q1[0]}
        y2={q1[1]}
        stroke={COR.estrutura}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </g>
  );
}
