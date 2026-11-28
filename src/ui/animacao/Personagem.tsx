import type { Musculo } from '../../core/animacao';
import { COMPRIMENTOS as L } from '../../core/animacao';
import { capsula, COR } from './formas';

/** Nomes dos grupos que recebem transform a cada quadro. */
export type GrupoRig =
  'raiz' | 'cabeca' | `${'bracoProx' | 'bracoDist' | 'pernaProx' | 'pernaDist'}${1 | 2 | 3}`;

export type Registrar = (nome: GrupoRig) => (el: SVGGElement | null) => void;

const M = (props: { ativo: boolean; children: React.ReactNode }) =>
  props.ativo ? <g className="musculo">{props.children}</g> : null;

function Braco({ lado, reg, m }: { lado: 'Prox' | 'Dist'; reg: Registrar; m: Set<Musculo> }) {
  const k = `braco${lado}` as const;
  return (
    <g ref={reg(`${k}1`)}>
      <path d={capsula(L.braco, 5.6, 4.4)} fill={COR.pele} />
      <path d={capsula(12, 6.6, 6)} fill={COR.camiseta} />
      <M ativo={m.has('deltoide')}>
        <ellipse cx="3" cy="-1.5" rx="5" ry="4" />
      </M>
      <M ativo={m.has('biceps')}>
        <ellipse cx="17" cy="-2.2" rx="8" ry="2.8" />
      </M>
      <M ativo={m.has('triceps')}>
        <ellipse cx="15" cy="2.6" rx="9" ry="2.8" />
      </M>
      <g ref={reg(`${k}2`)}>
        <path d={capsula(L.antebraco, 4.4, 3.3)} fill={COR.pele} />
        <g ref={reg(`${k}3`)}>
          <path d={capsula(L.mao - 2, 3.6, 3.2)} fill={COR.pele} />
        </g>
      </g>
    </g>
  );
}

function Perna({ lado, reg, m }: { lado: 'Prox' | 'Dist'; reg: Registrar; m: Set<Musculo> }) {
  const k = `perna${lado}` as const;
  return (
    <g ref={reg(`${k}1`)}>
      <path d={capsula(L.coxa, 8.6, 5.8)} fill={COR.pele} />
      <path d={capsula(24, 9.2, 7.6)} fill={COR.short} />
      <M ativo={m.has('quadriceps')}>
        <ellipse cx="25" cy="-3.6" rx="15" ry="3.6" />
      </M>
      <M ativo={m.has('posterior')}>
        <ellipse cx="24" cy="3.8" rx="15" ry="3.4" />
      </M>
      <g ref={reg(`${k}2`)}>
        <path d={capsula(L.canela, 5.8, 3.8)} fill={COR.pele} />
        <M ativo={m.has('panturrilha')}>
          <ellipse cx="13" cy="2.6" rx="9" ry="2.8" />
        </M>
        <g ref={reg(`${k}3`)}>
          {/* tênis: tornozelo na origem, sola no lado +y */}
          <path
            d="M-5,-3.5 L13,-2.6 Q20,-1.2 20,2.8 L20,4.6 L-5.5,4.6 Q-7,4.6 -7,2 L-7,-0.8 Q-7,-3.5 -5,-3.5 Z"
            fill={COR.destaque}
          />
          <rect x="-7" y="3.4" width="27" height="1.4" fill={COR.short} opacity="0.5" />
        </g>
      </g>
    </g>
  );
}

/** Personagem do FORJA em vista lateral, olhando para a direita. */
export function Personagem({ reg, musculos }: { reg: Registrar; musculos: Musculo[] }) {
  const m = new Set(musculos);
  const T = L.tronco;
  return (
    <g ref={reg('raiz')}>
      {/* lado distante: mais escuro (opacidade do grupo sobre o fundo) e levemente deslocado */}
      <g opacity="0.5" transform="translate(1.5,-2.5)">
        <Perna lado="Dist" reg={reg} m={m} />
        <g transform={`translate(${T},0)`}>
          <Braco lado="Dist" reg={reg} m={m} />
        </g>
      </g>

      {/* tronco: eixo x do quadril (0) ao ombro (52); frente = +y */}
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

      {/* pescoço + cabeça */}
      <g ref={reg('cabeca')}>
        <rect x="-2" y="-3.6" width={L.pescoco + 4} height="7.2" rx="3" fill={COR.pele} />
        <g transform={`translate(${L.pescoco + L.raioCabeca},0)`}>
          <circle r={L.raioCabeca} fill={COR.pele} />
          {/* cabelo na nuca e no topo */}
          <path d="M3.2,-9.5 A10,10 0 0 0 -8.6,-5 L-3,-6 Q1,-6.4 3.2,-9.5 Z" fill={COR.cabelo} />
          <path d="M3,-9.5 A10,10 0 0 1 3,9.5 Z" fill={COR.cabelo} />
          {/* faixa de cabeça */}
          <path d="M1.2,-9.9 L4.2,-9.1 L4.2,9.1 L1.2,9.9 Z" fill={COR.destaque} />
          {/* nariz e olho */}
          <path d="M-1,9.6 L-3.6,12.6 L-5.6,9.4 Z" fill={COR.pele} />
          <circle cx="-0.6" cy="6" r="1.1" fill={COR.cabelo} />
        </g>
      </g>

      <Perna lado="Prox" reg={reg} m={m} />
      <g transform={`translate(${T},0)`}>
        <Braco lado="Prox" reg={reg} m={m} />
      </g>
    </g>
  );
}
