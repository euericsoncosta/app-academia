import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { animacoes } from '../../data/animacoes';
import { exercicio } from '../../data';
import { ExercicioAnimado } from '../animacao/ExercicioAnimado';
import { IconeVoltar } from '../svg/Icones';

const QUADROS = [
  { rotulo: 'Início', u: 0 },
  { rotulo: 'Meio', u: 0.5 },
  { rotulo: 'Fim', u: 1 },
];

function Cartao({ id, tempo }: { id: string; tempo?: number }) {
  const [fixo, setFixo] = useState<number | undefined>();
  const ex = exercicio(id);
  return (
    <section className="card pilha" aria-labelledby={`t-${id}`} data-lab={id}>
      <h2 id={`t-${id}`} className="h3">
        {ex?.nome ?? id}
      </h2>
      <ExercicioAnimado
        id={id}
        progressoFixo={fixo}
        tempoFixo={fixo === undefined ? tempo : undefined}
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
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={fixo ?? 0}
          onChange={(e) => setFixo(Number(e.target.value))}
          style={{ accentColor: 'var(--color-primary)' }}
        />
      </label>
      <p className="muted pequeno">{animacoes[id]?.descricao}</p>
    </section>
  );
}

/** Rota de pré-visualização das animações (/#/lab/animacoes). Fora da navegação. */
export function LabAnimacoes() {
  const [busca] = useSearchParams();
  const t = busca.get('t');
  const tempo = t === null ? undefined : Number(t);
  return (
    <main className="tela">
      <Link to="/" className="btn btn--fantasma voltar">
        <IconeVoltar /> Início
      </Link>
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">Laboratório</p>
        <h1>Animações</h1>
        <p className="muted pequeno">
          Validação do rig 2D com 3 exercícios. Ciclo: concêntrica 1,2 s, pausa 0,3 s, excêntrica 2
          s, pausa 0,5 s.
        </p>
      </header>
      {Object.keys(animacoes).map((id) => (
        <Cartao key={id} id={id} tempo={tempo} />
      ))}
    </main>
  );
}

export default LabAnimacoes;
