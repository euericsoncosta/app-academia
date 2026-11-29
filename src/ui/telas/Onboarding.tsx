import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { avisoMetaAlta, divisaoEfetiva, type Nivel, type TipoDivisao } from '../../core';
import { useApp } from '../contexto';
import { Bigorna } from '../svg/Bigorna';
import { EscolhaDivisao } from '../components/EscolhaDivisao';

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

/** Rascunho do onboarding na memória: abrir o guia de segurança e voltar não perde as escolhas. */
interface Rascunho {
  passo: number;
  nivel?: Nivel;
  meta?: number;
  divisao?: TipoDivisao;
  ciente: boolean;
}
const rascunho: Rascunho = { passo: 0, ciente: false };
/** Chamadas só em handlers de evento, nunca durante a renderização. */
function guardar(r: Partial<Rascunho>) {
  Object.assign(rascunho, r);
}
function zerarRascunho() {
  for (const k of Object.keys(rascunho) as (keyof Rascunho)[]) delete rascunho[k];
  Object.assign(rascunho, { passo: 0, ciente: false });
}

export function Onboarding() {
  const { config, salvarConfig } = useApp();
  const nav = useNavigate();
  const [passo, setPassoLocal] = useState(rascunho.passo);
  const [nivel, setNivelLocal] = useState<Nivel>(rascunho.nivel ?? config.nivel);
  const [meta, setMetaLocal] = useState(rascunho.meta ?? config.metaSemanal);
  const [ciente, setCienteLocal] = useState(rascunho.ciente);
  const [escolhida, setEscolhidaLocal] = useState<TipoDivisao | undefined>(rascunho.divisao);
  // Padrão já marcado: a recomendada da meta (ou a escolhida, se existir para a meta).
  const divisao = divisaoEfetiva({ divisao: escolhida ?? null, metaSemanal: meta, nivel });
  const setDivisao = (v: TipoDivisao) => {
    guardar({ divisao: v });
    setEscolhidaLocal(v);
  };
  const setPasso = (v: number) => {
    guardar({ passo: v });
    setPassoLocal(v);
  };
  const setNivel = (v: Nivel) => {
    guardar({ nivel: v });
    setNivelLocal(v);
  };
  const setMeta = (v: number) => {
    guardar({ meta: v });
    setMetaLocal(v);
  };
  const setCiente = (v: boolean) => {
    guardar({ ciente: v });
    setCienteLocal(v);
  };

  async function concluir() {
    const agora = Date.now();
    await salvarConfig({
      nivel,
      metaSemanal: meta,
      divisao,
      divisaoDesde: agora,
      cicloDesde: agora,
      variacao: 0,
      onboardingConcluido: true,
    });
    zerarRascunho();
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
                </span>
                <span className="muted pequeno">{n.desc}</span>
              </button>
            ))}
          </div>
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
          {avisoMetaAlta(nivel, meta) && (
            <p className="aviso-discreto" role="note" data-aviso-meta-alta>
              {avisoMetaAlta(nivel, meta)}
            </p>
          )}
          <h2 id="t-divisao-onb" className="h3">
            Sua divisão
          </h2>
          <p className="muted pequeno">
            Opcional: a recomendada já está marcada. Dá para mudar depois no Perfil. O próximo
            treino é sempre o seguinte da rotação, em qualquer dia.
          </p>
          <EscolhaDivisao
            meta={meta}
            nivel={nivel}
            valor={divisao}
            rotuloId="t-divisao-onb"
            onEscolher={setDivisao}
          />
          <div className="aviso" role="note">
            <p>
              <strong>Aviso de saúde.</strong> O FORJA não substitui avaliação médica ou de um
              profissional de educação física. Pare imediatamente se sentir dor aguda, tontura,
              falta de ar ou mal-estar.
            </p>
            <p>
              <Link to="/guia">Leia o guia de segurança</Link>: aquecimento, respiração, descanso e
              sinais para parar.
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
