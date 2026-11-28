import type { Musculo, Vista } from '../../core/animacao';
import { COMPRIMENTOS as L } from '../../core/animacao';
import { capsula, COR } from './formas';

/**
 * Personagem do FORJA desenhado como segmentos independentes. Cada segmento é posicionado a cada
 * quadro por `translate(início) rotate(ângulo) scale(projeção, espelho)`, com os pontos calculados
 * pela cinemática do core. Vista lateral (lado distante mais escuro) ou frontal (espelhada).
 */
export type Segmento =
  | 'tronco'
  | 'cabeca'
  | `${'bracoProx' | 'bracoDist' | 'pernaProx' | 'pernaDist'}${1 | 2 | 3}`
  | 'ladoDistante';

export type Registrar = (nome: Segmento) => (el: SVGGElement | null) => void;

const M = ({ ativo, children }: { ativo: boolean; children: React.ReactNode }) =>
  ativo ? <g className="musculo">{children}</g> : null;

interface P {
  reg: Registrar;
  m: Set<Musculo>;
  frontal: boolean;
}

function Braco({ lado, reg, m, frontal }: P & { lado: 'Prox' | 'Dist' }) {
  const k = `braco${lado}` as const;
  const y = frontal ? 0 : 1; // na vista frontal o músculo fica de frente para quem olha
  return (
    <>
      <g ref={reg(`${k}1`)}>
        <path d={capsula(L.braco, 5.6, 4.4)} fill={COR.pele} />
        <path d={capsula(12, 6.6, 6)} fill={COR.camiseta} />
        <M ativo={m.has('deltoide')}>
          <ellipse cx="3" cy="-1.5" rx="5" ry="4" />
        </M>
        <M ativo={m.has('biceps')}>
          <ellipse cx="17" cy={-2.2 * y} rx="8" ry="2.8" />
        </M>
        <M ativo={m.has('triceps')}>
          <ellipse cx="15" cy={2.6 * y} rx="9" ry="2.8" />
        </M>
      </g>
      <g ref={reg(`${k}2`)}>
        <path d={capsula(L.antebraco, 4.4, 3.3)} fill={COR.pele} />
      </g>
      <g ref={reg(`${k}3`)}>
        <path d={capsula(L.mao - 2, 3.6, 3.2)} fill={COR.pele} />
      </g>
    </>
  );
}

function Perna({ lado, reg, m, frontal }: P & { lado: 'Prox' | 'Dist' }) {
  const k = `perna${lado}` as const;
  const y = frontal ? 0 : 1;
  return (
    <>
      <g ref={reg(`${k}1`)}>
        <path d={capsula(L.coxa, 8.6, 5.8)} fill={COR.pele} />
        <path d={capsula(24, 9.2, 7.6)} fill={COR.short} />
        <M ativo={m.has('quadriceps')}>
          <ellipse cx="25" cy={-3.6 * y} rx="15" ry="3.6" />
        </M>
        <M ativo={m.has('posterior')}>
          <ellipse cx="24" cy={3.8 * y} rx="15" ry="3.4" />
        </M>
      </g>
      <g ref={reg(`${k}2`)}>
        <path d={capsula(L.canela, 5.8, 3.8)} fill={COR.pele} />
        <M ativo={m.has('panturrilha')}>
          <ellipse cx="13" cy={2.6 * y} rx="9" ry="2.8" />
        </M>
      </g>
      <g ref={reg(`${k}3`)}>
        {/* tênis: tornozelo na origem, sola no lado +y */}
        <path
          d="M-5,-3.5 L13,-2.6 Q20,-1.2 20,2.8 L20,4.6 L-5.5,4.6 Q-7,4.6 -7,2 L-7,-0.8 Q-7,-3.5 -5,-3.5 Z"
          fill={COR.destaque}
        />
      </g>
    </>
  );
}

function TroncoLateral({ m }: { m: Set<Musculo> }) {
  const T = L.tronco;
  return (
    <>
      <path
        d={`M-4,-9.5 Q-6,0 -3,10 L18,9.5 Q36,10.5 44,12 Q${T + 3},10 ${T + 3},5 L${T + 3},-6 Q${T},-10 44,-10.5 Q30,-8.5 18,-9 Z`}
        fill={COR.camiseta}
      />
      <path d="M-4,-9.5 Q-6,0 -3,10 L9,10 L9,-9.5 Z" fill={COR.short} />
      <M ativo={m.has('peitoral')}>
        <path d="M30,9.6 Q40,12.6 48,10.4 Q52,8 50,3 Q41,6.4 31,5.6 Z" />
      </M>
      <M ativo={m.has('abdomen')}>
        <ellipse cx="22" cy="7.4" rx="10" ry="2.6" />
      </M>
      <M ativo={m.has('dorsal')}>
        <path d="M18,-8.6 Q32,-12 46,-9.8 Q36,-6.4 22,-5.6 Z" />
      </M>
      <M ativo={m.has('gluteos')}>
        <ellipse cx="2" cy="-6.4" rx="7.5" ry="4.6" />
      </M>
    </>
  );
}

/** Tronco de frente: eixo x da pelve (0) aos ombros (52); y = lado (+ direita da tela). */
function TroncoFrontal({ m }: { m: Set<Musculo> }) {
  const T = L.tronco;
  return (
    <>
      <path
        d={`M-5,-14 Q-6,0 -5,14 L14,12.5 Q30,14 42,17 Q${T + 2},20 ${T + 3},14 L${T + 3},-14 Q${T + 2},-20 42,-17 Q30,-14 14,-12.5 Z`}
        fill={COR.camiseta}
      />
      <path d="M-5,-14 Q-6,0 -5,14 L9,13 L9,-13 Z" fill={COR.short} />
      <M ativo={m.has('peitoral')}>
        <ellipse cx="40" cy="7.5" rx="7" ry="6.5" />
        <ellipse cx="40" cy="-7.5" rx="7" ry="6.5" />
      </M>
      <M ativo={m.has('abdomen')}>
        <rect x="14" y="-6" width="18" height="12" rx="4" />
      </M>
      <M ativo={m.has('dorsal')}>
        <ellipse cx="32" cy="13.5" rx="9" ry="2.6" />
        <ellipse cx="32" cy="-13.5" rx="9" ry="2.6" />
      </M>
      <M ativo={m.has('gluteos')}>
        <ellipse cx="6" cy="13.5" rx="6" ry="3" />
        <ellipse cx="6" cy="-13.5" rx="6" ry="3" />
      </M>
      <M ativo={m.has('adutores')}>
        <ellipse cx="-3" cy="4" rx="5.5" ry="3" />
        <ellipse cx="-3" cy="-4" rx="5.5" ry="3" />
      </M>
    </>
  );
}

function Cabeca({ frontal }: { frontal: boolean }) {
  const c = L.pescoco + L.raioCabeca;
  return (
    <>
      <rect x="-2" y="-3.6" width={L.pescoco + 4} height="7.2" rx="3" fill={COR.pele} />
      <g transform={`translate(${c},0)`}>
        {frontal ? (
          <>
            <circle cx="-1" cy="10" r="2.6" fill={COR.pele} />
            <circle cx="-1" cy="-10" r="2.6" fill={COR.pele} />
            <circle r={L.raioCabeca} fill={COR.pele} />
            <path d="M3.2,-9.5 A10,10 0 0 1 3.2,9.5 Z" fill={COR.cabelo} />
            <path d="M1.2,-9.9 L4.2,-9.1 L4.2,9.1 L1.2,9.9 Z" fill={COR.destaque} />
            <circle cx="-1" cy="3.6" r="1.1" fill={COR.cabelo} />
            <circle cx="-1" cy="-3.6" r="1.1" fill={COR.cabelo} />
            <path
              d="M-5.5,-2.2 Q-6.6,0 -5.5,2.2"
              fill="none"
              stroke={COR.cabelo}
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </>
        ) : (
          <>
            <circle r={L.raioCabeca} fill={COR.pele} />
            <path d="M3.2,-9.5 A10,10 0 0 0 -8.6,-5 L-3,-6 Q1,-6.4 3.2,-9.5 Z" fill={COR.cabelo} />
            <path d="M3,-9.5 A10,10 0 0 1 3,9.5 Z" fill={COR.cabelo} />
            <path d="M1.2,-9.9 L4.2,-9.1 L4.2,9.1 L1.2,9.9 Z" fill={COR.destaque} />
            <path d="M-1,9.6 L-3.6,12.6 L-5.6,9.4 Z" fill={COR.pele} />
            <circle cx="-0.6" cy="6" r="1.1" fill={COR.cabelo} />
          </>
        )}
      </g>
    </>
  );
}

export function Personagem({
  reg,
  musculos,
  vista,
}: {
  reg: Registrar;
  musculos: Musculo[];
  vista: Vista;
}) {
  const m = new Set(musculos);
  const frontal = vista === 'frontal';
  const p = { reg, m, frontal };
  if (frontal) {
    return (
      <g>
        <Perna lado="Prox" {...p} />
        <Perna lado="Dist" {...p} />
        <g ref={reg('tronco')}>
          <TroncoFrontal m={m} />
        </g>
        <g ref={reg('cabeca')}>
          <Cabeca frontal />
        </g>
        <Braco lado="Prox" {...p} />
        <Braco lado="Dist" {...p} />
      </g>
    );
  }
  return (
    <g>
      {/* lado distante: mais escuro (opacidade do grupo sobre o fundo) e levemente deslocado */}
      <g ref={reg('ladoDistante')} opacity="0.5">
        <Perna lado="Dist" {...p} />
        <Braco lado="Dist" {...p} />
      </g>
      <g ref={reg('tronco')}>
        <TroncoLateral m={m} />
      </g>
      <g ref={reg('cabeca')}>
        <Cabeca frontal={false} />
      </g>
      <Perna lado="Prox" {...p} />
      <Braco lado="Prox" {...p} />
    </g>
  );
}
