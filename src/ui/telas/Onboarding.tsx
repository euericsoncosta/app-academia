import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Nivel } from '../../core';
import { useApp } from '../contexto';
import { Bigorna } from '../svg/Bigorna';
import { SeloEmBreve } from '../components/SeloEmBreve';

const NIVEIS: { id: Nivel; nome: string; desc: string }[] = [
  {
    id: 'iniciante',
    nome: 'Iniciante',
    desc: 'Treino há menos de 6 meses ou estou voltando agora.',
  },
  {
    id: 'intermediario',
    nome: 'Intermediário',
    desc: 'Treino com regularidade há 6 meses a 2 anos.',
  },
  { id: 'avancado', nome: 'Avançado', desc: 'Treino há mais de 2 anos e conheço bem a técnica.' },
];

export function Onboarding() {
  const { config, salvarConfig } = useApp();
  const nav = useNavigate();
  const [passo, setPasso] = useState(0);
  const [nivel, setNivel] = useState<Nivel>(config.nivel);
  const [meta, setMeta] = useState(config.metaSemanal);
  const [ciente, setCiente] = useState(false);

  async function concluir() {
    await salvarConfig({ nivel, metaSemanal: meta, onboardingConcluido: true });
    nav('/', { replace: true });
  }

  return (
    <main className="tela tela--cheia">
      <p className="sr-only">Passo {passo + 1} de 3</p>
      <div className="passos" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i} className={i <= passo ? 'ativo' : ''} />
        ))}
      </div>

      {passo === 0 && (
        <section
          className="pilha centro cresce"
          style={{ justifyContent: 'center', gap: 'var(--sp-6)' }}
        >
          <Bigorna expressao="animado" tamanho={160} titulo="Bigorna, o mascote do FORJA" />
          <h1>FORJA</h1>
          <p className="muted" style={{ fontSize: 'var(--fs-lg)' }}>
            A força é forjada série a série.
          </p>
          <p className="muted">
            Treino guiado, cronômetro de descanso e suas cargas salvas. Funciona offline.
          </p>
        </section>
      )}

      {passo === 1 && (
        <section className="pilha cresce" aria-labelledby="t-nivel">
          <h1 id="t-nivel">Qual seu nível?</h1>
          <p className="muted">Dá para mudar depois no Perfil.</p>
          <div role="radiogroup" aria-labelledby="t-nivel" className="pilha">
            {NIVEIS.map((n) => (
              <button
                key={n.id}
                type="button"
                role="radio"
                aria-checked={nivel === n.id}
                className="opcao"
                onClick={() => setNivel(n.id)}
              >
                <span className="titulo" style={{ fontSize: 'var(--fs-lg)' }}>
                  {n.nome}
                  {n.id !== 'iniciante' && <SeloEmBreve />}
                </span>
                <span className="muted pequeno">{n.desc}</span>
              </button>
            ))}
          </div>
          {nivel !== 'iniciante' && (
            <p className="muted pequeno">
              Programas intermediário e avançado chegam na próxima versão. Até lá, você treina com o
              Iniciante ABC.
            </p>
          )}
        </section>
      )}

      {passo === 2 && (
        <section className="pilha cresce" aria-labelledby="t-meta">
          <h1 id="t-meta">Quantos dias por semana?</h1>
          <p className="muted">Sua meta semanal. Constância vence intensidade.</p>
          <div role="radiogroup" aria-labelledby="t-meta" className="chips">
            {[2, 3, 4, 5, 6].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={meta === n}
                aria-label={`${n} dias`}
                className="chip num"
                style={{ fontSize: 'var(--fs-lg)', minWidth: 56 }}
                onClick={() => setMeta(n)}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="aviso" role="note">
            <p>
              <strong>Aviso de saúde.</strong> O FORJA não substitui avaliação médica ou de um
              profissional de educação física. Pare imediatamente se sentir dor aguda, tontura,
              falta de ar ou mal-estar.
            </p>
          </div>
          <label className="check">
            <input type="checkbox" checked={ciente} onChange={(e) => setCiente(e.target.checked)} />
            <span>Li e entendi.</span>
          </label>
        </section>
      )}

      <div className="rodape-fixo pilha">
        {passo < 2 ? (
          <button className="btn btn--principal" onClick={() => setPasso(passo + 1)}>
            {passo === 0 ? 'Vamos começar' : 'Próximo'}
          </button>
        ) : (
          <button className="btn btn--principal" disabled={!ciente} onClick={concluir}>
            Começar a forjar
          </button>
        )}
        {passo > 0 && (
          <button className="btn btn--fantasma" onClick={() => setPasso(passo - 1)}>
            Voltar
          </button>
        )}
      </div>
    </main>
  );
}
