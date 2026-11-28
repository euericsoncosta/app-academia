import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { animacoes } from '../../data/animacoes';
import { exercicio, modelos } from '../../data';
import { ExercicioAnimado } from '../animacao/ExercicioAnimado';
import { IconeVoltar } from '../svg/Icones';

const QUADROS = [
  { rotulo: 'Início', u: 0 },
  { rotulo: 'Meio', u: 0.5 },
  { rotulo: 'Fim', u: 1 },
];

function Cartao({ id, tempo }: { id: string; tempo?: number }) {
  const [fixo, setFixo] = useState<number | undefined>();
  const controle = useRef<HTMLInputElement>(null);
  const ex = exercicio(id);
  const anim = animacoes[id];
  // Em "Animado", o controle acompanha a animação sem re-render do React.
  const ultimaEscrita = useRef(0);
  const aoQuadro = (u: number) => {
    // Atualiza o controle no máximo a cada 100 ms: acompanha o movimento sem custar quadros.
    const agora = performance.now();
    if (fixo !== undefined || !controle.current || agora - ultimaEscrita.current < 100) return;
    ultimaEscrita.current = agora;
    controle.current.value = u.toFixed(2);
  };
  return (
    <section className="card pilha" aria-labelledby={`t-${id}`} data-lab={id}>
      <h3 id={`t-${id}`}>
        {ex?.nome ?? id}
        {anim?.vista === 'frontal' && <span className="selo selo--neutro">Vista frontal</span>}
      </h3>
      <ExercicioAnimado
        id={id}
        progressoFixo={fixo}
        tempoFixo={fixo === undefined ? tempo : undefined}
        aoQuadro={aoQuadro}
      />
      <div className="chips" role="group" aria-label="Quadro da animação">
        <button
          type="button"
          className="chip"
          aria-pressed={fixo === undefined}
          onClick={() => setFixo(undefined)}
        >
          Animado
        </button>
        {QUADROS.map((q) => (
          <button
            key={q.rotulo}
            type="button"
            className="chip"
            aria-pressed={fixo === q.u}
            onClick={() => setFixo(q.u)}
          >
            {q.rotulo}
          </button>
        ))}
      </div>
      <label className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <span className="rotulo">Progresso do movimento</span>
        <input
          ref={controle}
          type="range"
          min={0}
          max={1}
          step={0.01}
          defaultValue={0}
          onInput={(e) => setFixo(Number((e.target as HTMLInputElement).value))}
          style={{ accentColor: 'var(--color-primary)' }}
        />
      </label>
      <p className="muted pequeno">{anim?.descricao}</p>
    </section>
  );
}

/** Rota de pré-visualização das animações (/#/lab/animacoes). Fora da navegação do app. */
export function LabAnimacoes() {
  const [busca] = useSearchParams();
  const t = busca.get('t');
  const tempo = t === null ? undefined : Number(t);
  const abc = modelos.iniciante.abc;
  const noPrograma = new Set(abc.dias.flatMap((d) => d.itens.map((i) => i.exercicioId)));
  const ids = Object.keys(animacoes);
  const comMaquina = (id: string) => !!exercicio(id)?.requer.includes('maquinas');
  const grupos = [
    ...abc.dias.map((d) => ({
      titulo: `Iniciante ${d.titulo} · ${d.foco}`,
      ids: d.itens.map((i) => i.exercicioId),
    })),
    {
      titulo: 'Outros com máquinas',
      ids: ids.filter((id) => !noPrograma.has(id) && comMaquina(id)),
    },
    {
      titulo: 'Halteres, barra e peso corporal',
      ids: ids.filter((id) => !noPrograma.has(id) && !comMaquina(id)),
    },
  ];
  return (
    <main className="tela">
      <Link to="/" className="btn btn--fantasma voltar">
        <IconeVoltar /> Início
      </Link>
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">Laboratório</p>
        <h1>Animações</h1>
        <p className="muted pequeno">
          {Object.keys(animacoes).length} exercícios no rig 2D. Ciclo: concêntrica 1,2 s, pausa 0,3
          s, excêntrica 2 s, pausa 0,5 s. Arraste o progresso para pausar num ponto do movimento.
        </p>
      </header>
      {grupos.map((g, gi) => (
        <section key={g.titulo} className="pilha" aria-labelledby={`grupo-${gi}`}>
          <h2 id={`grupo-${gi}`}>{g.titulo}</h2>
          {g.ids
            .filter((id) => animacoes[id])
            .map((id) => (
              <Cartao key={id} id={id} tempo={tempo} />
            ))}
        </section>
      ))}
    </main>
  );
}

export default LabAnimacoes;
