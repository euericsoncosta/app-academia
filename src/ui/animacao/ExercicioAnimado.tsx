import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  direcao,
  distancia,
  estadoNoTempo,
  pontoAncorado,
  pontosDaPose,
  poseNoProgresso,
  PALCO,
  type AnimacaoExercicio,
  type Efetor,
  type Pontos,
  type PontosMembro,
  type Vec,
} from '../../core/animacao';
import { animacaoDe } from '../../data/animacoes';
import { Personagem, type Segmento } from './Personagem';
import type { Movimento } from './equipamentos';
import { PECAS } from './pecas';
import { COR } from './formas';

interface Props {
  id: string;
  /** Largura máxima em px (a altura acompanha a proporção do palco). */
  largura?: number;
  controles?: boolean;
  /** Congela a animação neste progresso (0 = início, 1 = fim). Usado no laboratório. */
  progressoFixo?: number;
  /** Congela num instante do ciclo (segundos), com easing e pulso. Usado para gerar GIFs. */
  tempoFixo?: number;
  /** Chamado a cada quadro desenhado com o progresso do movimento (0..1). */
  aoQuadro?: (u: number) => void;
  className?: string;
}

interface Movel {
  el: SVGElement;
  mov: Movimento;
  efetor: Efetor;
  ao: number;
  perp: number;
  a0: Vec;
}

const f2 = (n: number) => n.toFixed(2);
const DESLOC_DISTANTE: Vec = [1.5, -2.5]; // no referencial do tronco

function transformSegmento(inicio: Vec, ang: number, proj: number, espelho: number): string {
  return `translate(${f2(inicio[0])},${f2(inicio[1])}) rotate(${f2(ang)}) scale(${f2(proj)},${espelho})`;
}

function transformsDosPontos(k: Pontos, tronco: number, cabeca: number): Map<Segmento, string> {
  const t = new Map<Segmento, string>();
  t.set('tronco', `translate(${f2(k.quadril[0])},${f2(k.quadril[1])}) rotate(${f2(tronco)})`);
  t.set('cabeca', `translate(${f2(k.ombro[0])},${f2(k.ombro[1])}) rotate(${f2(tronco + cabeca)})`);
  const membro = (nome: 'bracoProx' | 'bracoDist' | 'pernaProx' | 'pernaDist', m: PontosMembro) => {
    const inicios = [m.base, m.meio, m.ponta];
    for (let i = 0; i < 3; i++)
      t.set(
        `${nome}${(i + 1) as 1 | 2 | 3}`,
        transformSegmento(inicios[i]!, m.abs[i]!, m.proj[i]!, m.espelho),
      );
  };
  membro('bracoProx', k.bracoProx);
  membro('bracoDist', k.bracoDist);
  membro('pernaProx', k.pernaProx);
  membro('pernaDist', k.pernaDist);
  const [c, s] = direcao(tronco);
  t.set(
    'ladoDistante',
    `translate(${f2(c * DESLOC_DISTANTE[0] - s * DESLOC_DISTANTE[1])},${f2(s * DESLOC_DISTANTE[0] + c * DESLOC_DISTANTE[1])})`,
  );
  return t;
}

function aplicarMovel(m: Movel, atual: Vec) {
  const d: Vec = [atual[0] - m.a0[0], atual[1] - m.a0[1]];
  const subida = (mov: { origem?: Vec; fator: number }) =>
    (mov.origem
      ? distancia(atual, mov.origem) - distancia(m.a0, mov.origem)
      : Math.hypot(d[0], d[1])) * mov.fator;
  switch (m.mov.tipo) {
    case 'transladar':
      m.el.setAttribute('transform', `translate(${f2(d[0])},${f2(d[1])})`);
      break;
    case 'cabo':
      m.el.setAttribute('x2', f2(atual[0]));
      m.el.setAttribute('y2', f2(atual[1]));
      break;
    case 'pilha':
      m.el.setAttribute('transform', `translate(0,${f2(-subida(m.mov))})`);
      break;
    case 'caboPilha':
      m.el.setAttribute('y2', f2(m.mov.topo - subida(m.mov)));
      break;
  }
}

function usePrefereMenosMovimento(): boolean {
  const consulta = '(prefers-reduced-motion: reduce)';
  const [v, setV] = useState(
    () => typeof matchMedia === 'function' && matchMedia(consulta).matches,
  );
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const mq = matchMedia(consulta);
    const ao = () => setV(mq.matches);
    mq.addEventListener('change', ao);
    return () => mq.removeEventListener('change', ao);
  }, []);
  return v;
}

const chaveMembro = (e: Efetor) =>
  (
    ({
      maoProx: 'bracoProx',
      maoDist: 'bracoDist',
      peProx: 'pernaProx',
      peDist: 'pernaDist',
    }) as const
  )[e];

/** Seta do movimento concêntrico (usada quando a animação está desligada). */
function SetaMovimento({ anim }: { anim: AnimacaoExercicio }) {
  const e = anim.setaEfetor ?? anim.trilhos[0] ?? 'maoProx';
  const vista = anim.vista ?? 'lateral';
  const k0 = pontosDaPose(anim.poses[0]!, vista);
  const k1 = pontosDaPose(anim.poses[anim.poses.length - 1]!, vista);
  // Mãos e pés presos (flexão, elevação pélvica): a seta segue o ombro ou o quadril.
  const candidatos: [Vec, Vec][] = [
    [k0[chaveMembro(e)].ponta, k1[chaveMembro(e)].ponta],
    [k0.ombro, k1.ombro],
    [k0.quadril, k1.quadril],
  ];
  const [a, b] = candidatos.find(([p, q]) => distancia(p, q) > 1) ?? candidatos[0]!;
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const lado = anim.setaLado;
  const off: Vec = [-Math.sin(ang) * 22 * lado, Math.cos(ang) * 22 * lado];
  const p1: Vec = [a[0] + off[0], a[1] + off[1]];
  const p2: Vec = [b[0] + off[0] - Math.cos(ang) * 4, b[1] + off[1] - Math.sin(ang) * 4];
  const ponta = (s: number): Vec => [p2[0] - 7 * Math.cos(ang + s), p2[1] - 7 * Math.sin(ang + s)];
  return (
    <g
      stroke={COR.destaque}
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <line x1={p1[0]} y1={p1[1]} x2={p2[0]} y2={p2[1]} strokeDasharray="4 4" />
      <polyline points={`${ponta(0.5).join(',')} ${p2.join(',')} ${ponta(-0.5).join(',')}`} />
    </g>
  );
}

export function ExercicioAnimado({
  id,
  largura = 360,
  controles = true,
  progressoFixo,
  tempoFixo,
  aoQuadro,
  className,
}: Props) {
  const anim = animacaoDe(id);
  const vista = anim?.vista ?? 'lateral';
  const svgRef = useRef<SVGSVGElement>(null);
  const segmentos = useRef(new Map<Segmento, SVGGElement>());
  const moveis = useRef<Movel[]>([]);
  const aoQuadroRef = useRef(aoQuadro);
  const [pausado, setPausado] = useState(false);
  const [visivel, setVisivel] = useState(true);
  const reduzido = usePrefereMenosMovimento();
  const t0 = useRef(0);
  const tPausa = useRef(0);

  useEffect(() => {
    aoQuadroRef.current = aoQuadro;
  }, [aoQuadro]);

  const reg = useCallback(
    (nome: Segmento) => (el: SVGGElement | null) => {
      if (el) segmentos.current.set(nome, el);
      else segmentos.current.delete(nome);
    },
    [],
  );

  const pontos0 = useMemo(() => (anim ? pontosDaPose(anim.poses[0]!, vista) : null), [anim, vista]);

  const desenhar = useCallback(
    (u: number, pulso: number) => {
      if (!anim) return;
      const pose = poseNoProgresso(anim, u);
      const k = pontosDaPose(pose, vista);
      const tr = transformsDosPontos(k, pose.tronco, pose.cabeca);
      for (const [nome, el] of segmentos.current) {
        const v = tr.get(nome);
        if (v) el.setAttribute('transform', v);
      }
      for (const m of moveis.current) aplicarMovel(m, pontoAncorado(k, m.efetor, m.ao, m.perp));
      svgRef.current?.style.setProperty('--pulso', pulso.toFixed(3));
      aoQuadroRef.current?.(u);
    },
    [anim, vista],
  );

  // Primeiro quadro (antes da pintura) para não piscar a pose neutra.
  useLayoutEffect(() => {
    if (!anim) return;
    if (reduzido) desenhar(1, 1);
    else if (tempoFixo !== undefined) {
      const st = estadoNoTempo(anim.tempos, tempoFixo);
      desenhar(st.u, st.pulso);
    } else if (progressoFixo !== undefined) desenhar(progressoFixo, 1);
    else {
      const st = estadoNoTempo(anim.tempos, tPausa.current);
      desenhar(st.u, st.pulso);
    }
  }, [anim, reduzido, progressoFixo, tempoFixo, desenhar]);

  // Só anima quando aparece na tela (economiza bateria na lista da prévia).
  useEffect(() => {
    const el = svgRef.current;
    if (!el || typeof IntersectionObserver !== 'function') return;
    const io = new IntersectionObserver(([e]) => setVisivel(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (
      !anim ||
      reduzido ||
      pausado ||
      !visivel ||
      progressoFixo !== undefined ||
      tempoFixo !== undefined
    )
      return;
    let raf = 0;
    t0.current = performance.now() - tPausa.current * 1000;
    const quadro = (agora: number) => {
      const seg = (agora - t0.current) / 1000;
      tPausa.current = seg;
      const st = estadoNoTempo(anim.tempos, seg);
      desenhar(st.u, st.pulso);
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => cancelAnimationFrame(raf);
  }, [anim, reduzido, pausado, visivel, progressoFixo, tempoFixo, desenhar]);

  if (!anim || !pontos0) return null;

  const [vx, vy, vw, vh] = anim.enquadramento ?? [0, 0, PALCO.largura, PALCO.altura];
  const pecas = (frente: boolean) =>
    anim.equipamento
      .filter((p) => !!p.frente === frente)
      .map((p, i) => {
        const Peca = PECAS[p.peca];
        if (!Peca) return null;
        const ao = p.ancora?.ao ?? 0;
        const perp = p.ancora?.perp ?? 0;
        const a0: Vec = p.segue ? pontoAncorado(pontos0, p.segue, ao, perp) : [p.x ?? 0, p.y ?? 0];
        const mover = (mov: Movimento) => (el: SVGElement | null) => {
          moveis.current = moveis.current.filter((m) => m.el.isConnected && m.el !== el);
          if (el && p.segue) moveis.current.push({ el, mov, efetor: p.segue, ao, perp, a0 });
        };
        return <Peca key={`${p.peca}-${i}`} peca={p} a0={a0} mover={mover} segue={p.segue} />;
      });

  return (
    <div className={`animacao ${className ?? ''}`} style={{ maxWidth: largura }}>
      <svg
        ref={svgRef}
        viewBox={`${vx} ${vy} ${vw} ${vh}`}
        role="img"
        aria-label={anim.descricao}
        className="animacao__palco"
      >
        <rect x={vx} y={vy} width={vw} height={vh} fill={COR.fundo} />
        <line
          x1={vx + 4}
          y1={PALCO.piso}
          x2={vx + vw - 4}
          y2={PALCO.piso}
          stroke={COR.piso}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {pecas(false)}
        <Personagem reg={reg} musculos={anim.musculos} vista={vista} />
        {pecas(true)}
        {reduzido && <SetaMovimento anim={anim} />}
      </svg>
      {controles && !reduzido && progressoFixo === undefined && tempoFixo === undefined && (
        <button
          type="button"
          className="animacao__botao"
          aria-label={pausado ? 'Reproduzir animação' : 'Pausar animação'}
          aria-pressed={pausado}
          onClick={() => setPausado((p) => !p)}
        >
          {pausado ? (
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M8 5v14l11-7z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}

export default ExercicioAnimado;
