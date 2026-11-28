import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  distancia,
  estadoNoTempo,
  pontosDaPose,
  poseNoProgresso,
  posicaoEfetor,
  COMPRIMENTOS as L,
  PALCO,
  type AnimacaoExercicio,
  type Efetor,
  type Pose,
  type Vec,
} from '../../core/animacao';
import { animacaoDe } from '../../data/animacoes';
import { Personagem, type GrupoRig } from './Personagem';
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
  className?: string;
}

interface Movel {
  el: SVGElement;
  mov: Movimento;
  efetor: Efetor;
}

const f1 = (n: number) => n.toFixed(2);

function transformsDaPose(p: Pose): Record<GrupoRig, string> {
  const b = (x: { ombro: number; cotovelo: number; punho: number }) => [
    `rotate(${f1(x.ombro)})`,
    `translate(${L.braco},0) rotate(${f1(x.cotovelo)})`,
    `translate(${L.antebraco},0) rotate(${f1(x.punho)})`,
  ];
  const pe = (x: { quadril: number; joelho: number; tornozelo: number }) => [
    `rotate(${f1(x.quadril)})`,
    `translate(${L.coxa},0) rotate(${f1(x.joelho)})`,
    `translate(${L.canela},0) rotate(${f1(x.tornozelo)})`,
  ];
  const [bp1, bp2, bp3] = b(p.bracoProx);
  const [bd1, bd2, bd3] = b(p.bracoDist);
  const [pp1, pp2, pp3] = pe(p.pernaProx);
  const [pd1, pd2, pd3] = pe(p.pernaDist);
  return {
    raiz: `translate(${f1(p.raiz[0])},${f1(p.raiz[1])}) rotate(${f1(p.tronco)})`,
    cabeca: `translate(${L.tronco},0) rotate(${f1(p.cabeca)})`,
    bracoProx1: bp1!,
    bracoProx2: bp2!,
    bracoProx3: bp3!,
    bracoDist1: bd1!,
    bracoDist2: bd2!,
    bracoDist3: bd3!,
    pernaProx1: pp1!,
    pernaProx2: pp2!,
    pernaProx3: pp3!,
    pernaDist1: pd1!,
    pernaDist2: pd2!,
    pernaDist3: pd3!,
  };
}

function aplicarMovel(m: Movel, atual: Vec, inicial: Vec) {
  const d: Vec = [atual[0] - inicial[0], atual[1] - inicial[1]];
  const subida = (mov: { origem?: Vec; fator: number }) =>
    (mov.origem
      ? distancia(atual, mov.origem) - distancia(inicial, mov.origem)
      : Math.hypot(d[0], d[1])) * mov.fator;
  switch (m.mov.tipo) {
    case 'transladar':
      m.el.setAttribute('transform', `translate(${f1(d[0])},${f1(d[1])})`);
      break;
    case 'cabo':
      m.el.setAttribute('x2', f1(atual[0] + (m.mov.desloc?.[0] ?? 0)));
      m.el.setAttribute('y2', f1(atual[1] + (m.mov.desloc?.[1] ?? 0)));
      break;
    case 'pilha':
      m.el.setAttribute('transform', `translate(0,${f1(-subida(m.mov))})`);
      break;
    case 'caboPilha':
      m.el.setAttribute('y2', f1(m.mov.topo[1] - subida(m.mov)));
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

/** Seta do movimento concêntrico (usada quando a animação está desligada). */
function SetaMovimento({ anim }: { anim: AnimacaoExercicio }) {
  const e = anim.trilhos[0];
  if (!e) return null;
  const a = posicaoEfetor(anim.poses[0]!, e);
  const b = posicaoEfetor(anim.poses[anim.poses.length - 1]!, e);
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const lado = anim.setaLado ?? 1;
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
  className,
}: Props) {
  const anim = animacaoDe(id);
  const svgRef = useRef<SVGSVGElement>(null);
  const grupos = useRef(new Map<GrupoRig, SVGGElement>());
  const moveis = useRef<Movel[]>([]);
  const [pausado, setPausado] = useState(false);
  const [visivel, setVisivel] = useState(true);
  const reduzido = usePrefereMenosMovimento();
  const t0 = useRef(0);
  const tPausa = useRef(0);

  const reg = useCallback(
    (nome: GrupoRig) => (el: SVGGElement | null) => {
      if (el) grupos.current.set(nome, el);
      else grupos.current.delete(nome);
    },
    [],
  );

  const iniciais = useMemo(() => {
    const m = new Map<Efetor, Vec>();
    if (anim)
      for (const e of ['maoProx', 'maoDist', 'peProx', 'peDist'] as const)
        m.set(e, posicaoEfetor(anim.poses[0]!, e));
    return m;
  }, [anim]);

  const desenhar = useCallback(
    (u: number, pulso: number) => {
      if (!anim) return;
      const pose = poseNoProgresso(anim, u);
      const tr = transformsDaPose(pose);
      for (const [nome, el] of grupos.current) el.setAttribute('transform', tr[nome]);
      const pts = pontosDaPose(pose);
      const atual: Record<Efetor, Vec> = {
        maoProx: pts.bracoProx.ponta,
        maoDist: pts.bracoDist.ponta,
        peProx: pts.pernaProx.ponta,
        peDist: pts.pernaDist.ponta,
      };
      for (const m of moveis.current) aplicarMovel(m, atual[m.efetor], iniciais.get(m.efetor)!);
      svgRef.current?.style.setProperty('--pulso', pulso.toFixed(3));
    },
    [anim, iniciais],
  );

  // Primeiro quadro (antes da pintura) para não piscar a pose neutra.
  useLayoutEffect(() => {
    if (!anim) return;
    if (reduzido) desenhar(1, 1);
    else if (tempoFixo !== undefined) {
      const st = estadoNoTempo(anim.tempos, tempoFixo);
      desenhar(st.u, st.pulso);
    } else if (progressoFixo !== undefined) desenhar(progressoFixo, 1);
    else desenhar(0, 0.35);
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

  if (!anim) return null;

  const mover = (efetor: Efetor | undefined) => (mov: Movimento) => (el: SVGElement | null) => {
    moveis.current = moveis.current.filter((m) => m.el.isConnected && m.el !== el);
    if (el && efetor) moveis.current.push({ el, mov, efetor });
  };
  const pecas = (frente: boolean) =>
    anim.equipamento
      .filter((p) => (p.params?.frente === 1) === frente)
      .map((p, i) => {
        const Peca = PECAS[p.peca];
        return Peca ? (
          <Peca key={`${p.peca}-${i}`} x={p.x} y={p.y} params={p.params} mover={mover(p.segue)} />
        ) : null;
      });

  return (
    <div className={`animacao ${className ?? ''}`} style={{ maxWidth: largura }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${PALCO.largura} ${PALCO.altura}`}
        role="img"
        aria-label={anim.descricao}
        className="animacao__palco"
      >
        <rect width={PALCO.largura} height={PALCO.altura} fill={COR.fundo} />
        {pecas(false)}
        <Personagem reg={reg} musculos={anim.musculos} />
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
