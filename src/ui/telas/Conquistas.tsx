import { Link } from 'react-router-dom';
import { CONQUISTAS } from '../../core';
import { useApp } from '../contexto';
import { Bigorna } from '../svg/Bigorna';
import { IconeVoltar } from '../svg/Icones';

const data = (ts: number) =>
  new Date(ts).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Conquistas: obtidas com data; as demais com a regra à vista (sem barra de progresso). */
export function Conquistas() {
  const { config } = useApp();
  const obtidas = CONQUISTAS.filter((c) => config.conquistas[c.id]);
  const faltam = CONQUISTAS.filter((c) => !config.conquistas[c.id]);
  return (
    <main className="tela">
      <Link to="/perfil" className="btn btn--fantasma voltar">
        <IconeVoltar /> Perfil
      </Link>
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">Perfil</p>
        <h1>Conquistas</h1>
        <p className="muted pequeno">
          Elas premiam constância, técnica e cuidado. Treinar além da sua meta ou repetir o mesmo
          grupo em dias seguidos não conta.
        </p>
      </header>

      <section className="pilha" aria-labelledby="c-obtidas">
        <h2 id="c-obtidas">
          Obtidas <span className="muted num">({obtidas.length})</span>
        </h2>
        {obtidas.length === 0 ? (
          <p className="muted">Nenhuma ainda. A primeira vem com o primeiro treino.</p>
        ) : (
          <ul className="lista">
            {obtidas.map((c) => {
              const o = config.conquistas[c.id]!;
              return (
                <li
                  key={c.id}
                  className="card linha conquista"
                  data-conquista={c.id}
                  data-obtida="true"
                >
                  <Bigorna expressao="comemorando" tamanho={44} />
                  <div className="pilha cresce" style={{ gap: 2 }}>
                    <h3>{c.nome}</h3>
                    <p className="pequeno">{c.regra}</p>
                    <p className="muted xs">
                      Em {data(o.em)}
                      {o.retroativa ? ' · do seu histórico' : ''}
                      {c.id === 'semana-perfeita' && config.semanasPerfeitas.length > 1
                        ? ` · ${config.semanasPerfeitas.length} semanas perfeitas`
                        : ''}
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {faltam.length > 0 && (
        <section className="pilha" aria-labelledby="c-faltam">
          <h2 id="c-faltam">
            Para conquistar <span className="muted num">({faltam.length})</span>
          </h2>
          <ul className="lista">
            {faltam.map((c) => (
              <li
                key={c.id}
                className="card linha conquista conquista--aberta"
                data-conquista={c.id}
                data-obtida="false"
              >
                <Bigorna expressao="neutro" tamanho={44} />
                <div className="pilha cresce" style={{ gap: 2 }}>
                  <h3>{c.nome}</h3>
                  <p className="pequeno">{c.regra}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
