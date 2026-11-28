import { useId, useState, type ReactNode } from 'react';

/** Gráficos em SVG próprio (sem biblioteca). Cores só por classes CSS ligadas aos tokens. */
export interface Ponto {
  rotulo: string;
  /** Rótulo completo para a tabela e o leitor de tela (ex.: "semana de 3/nov"). */
  rotuloLongo?: string;
  valor: number | null;
}

const L = 320;
const A = 150;
const M = { esq: 38, dir: 8, topo: 10, base: 24 };
const larguraUtil = L - M.esq - M.dir;
const alturaUtil = A - M.topo - M.base;

function escala(pontos: Ponto[]) {
  const max = Math.max(1, ...pontos.map((p) => p.valor ?? 0));
  // Teto "redondo" para as linhas de grade.
  const passo = Math.pow(10, Math.floor(Math.log10(max)));
  const teto = Math.ceil(max / passo) * passo;
  return { teto, y: (v: number) => M.topo + alturaUtil * (1 - v / teto) };
}

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(v);

function Eixos({
  teto,
  y,
  pontos,
  x,
}: {
  teto: number;
  y: (v: number) => number;
  pontos: Ponto[];
  x: (i: number) => number;
}) {
  const marcas = [0, teto / 2, teto];
  const passoRotulo = Math.ceil(pontos.length / 8);
  return (
    <g className="grafico__eixos">
      {marcas.map((m) => (
        <g key={m}>
          <line x1={M.esq} x2={L - M.dir} y1={y(m)} y2={y(m)} className="grafico__grade" />
          <text x={M.esq - 6} y={y(m) + 4} textAnchor="end" className="grafico__texto">
            {fmt(m)}
          </text>
        </g>
      ))}
      {pontos.map((p, i) =>
        i % passoRotulo === 0 ? (
          <text key={i} x={x(i)} y={A - 6} textAnchor="middle" className="grafico__texto">
            {p.rotulo}
          </text>
        ) : null,
      )}
    </g>
  );
}

export function GraficoBarras({ pontos, resumo }: { pontos: Ponto[]; resumo: string }) {
  const { teto, y } = escala(pontos);
  const passo = larguraUtil / Math.max(1, pontos.length);
  const x = (i: number) => M.esq + passo * (i + 0.5);
  const larg = Math.min(28, passo * 0.6);
  return (
    <svg viewBox={`0 0 ${L} ${A}`} className="grafico" role="img" aria-label={resumo}>
      <Eixos teto={teto} y={y} pontos={pontos} x={x} />
      {pontos.map((p, i) =>
        p.valor ? (
          <rect
            key={i}
            x={x(i) - larg / 2}
            y={y(p.valor)}
            width={larg}
            height={Math.max(0, y(0) - y(p.valor))}
            rx="3"
            className="grafico__barra"
          />
        ) : null,
      )}
    </svg>
  );
}

export function GraficoLinha({ pontos, resumo }: { pontos: Ponto[]; resumo: string }) {
  const { teto, y } = escala(pontos);
  const n = pontos.length;
  const x = (i: number) => (n <= 1 ? M.esq + larguraUtil / 2 : M.esq + (larguraUtil * i) / (n - 1));
  const validos = pontos.map((p, i) => ({ p, i })).filter(({ p }) => p.valor !== null);
  return (
    <svg viewBox={`0 0 ${L} ${A}`} className="grafico" role="img" aria-label={resumo}>
      <Eixos teto={teto} y={y} pontos={pontos} x={x} />
      <polyline
        points={validos.map(({ p, i }) => `${x(i).toFixed(1)},${y(p.valor!).toFixed(1)}`).join(' ')}
        className="grafico__linha"
      />
      {validos.map(({ p, i }) => (
        <circle key={i} cx={x(i)} cy={y(p.valor!)} r="4" className="grafico__ponto" />
      ))}
    </svg>
  );
}

/** Bloco com título, gráfico e a alternativa acessível em tabela. */
export function BlocoGrafico({
  titulo,
  pontos,
  unidade,
  rotuloColuna,
  formatar = fmt,
  children,
}: {
  titulo: string;
  pontos: Ponto[];
  unidade: string;
  rotuloColuna: string;
  /** Formatação do valor na tabela (ex.: minutos abaixo de 1 viram "<1"). */
  formatar?: (v: number) => string;
  children: ReactNode;
}) {
  const [tabela, setTabela] = useState(false);
  const id = useId();
  return (
    <section className="card pilha" aria-labelledby={`${id}-t`}>
      <div className="linha entre">
        <h3 id={`${id}-t`}>{titulo}</h3>
        <button
          type="button"
          className="btn btn--fantasma btn--compacto"
          aria-expanded={tabela}
          aria-controls={`${id}-tab`}
          onClick={() => setTabela((v) => !v)}
        >
          {tabela ? 'Ver gráfico' : 'Ver como tabela'}
        </button>
      </div>
      {tabela ? (
        <table className="tabela" id={`${id}-tab`}>
          <caption className="sr-only">{titulo}</caption>
          <thead>
            <tr>
              <th scope="col">{rotuloColuna}</th>
              <th scope="col">{unidade}</th>
            </tr>
          </thead>
          <tbody>
            {pontos.map((p, i) => (
              <tr key={i}>
                <td>{p.rotuloLongo ?? p.rotulo}</td>
                <td className="num">{p.valor === null ? '—' : formatar(p.valor)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        children
      )}
    </section>
  );
}
