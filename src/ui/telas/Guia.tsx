import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { guia } from '../../data/guia';
import { useApp } from '../contexto';

/** "Leitor atento": a seção precisa ficar visível na tela por este tempo, sem sair. */
export const LEITURA_MS = 3000;
import { IconeVoltar } from '../svg/Icones';

/** Guia de segurança. Acessível antes do onboarding (link na primeira tela), do Perfil e do aquecimento. */
export function Guia() {
  const nav = useNavigate();
  const { config, registrarAcao } = useApp();
  const jaLeu = config.guiaSinaisVistoEm !== null;

  // Conta a leitura só quando "Sinais para parar" fica visível por 3 s seguidos.
  useEffect(() => {
    if (jaLeu || typeof IntersectionObserver === 'undefined') return;
    const alvo = document.getElementById('guia-parar');
    if (!alvo) return;
    let timer: number | undefined;
    const obs = new IntersectionObserver(
      ([e]) => {
        window.clearTimeout(timer);
        if (e?.isIntersecting) {
          timer = window.setTimeout(() => {
            obs.disconnect();
            void registrarAcao({ guiaSinaisVistoEm: Date.now() });
          }, LEITURA_MS);
        }
      },
      { threshold: 0.6 },
    );
    obs.observe(alvo);
    return () => {
      window.clearTimeout(timer);
      obs.disconnect();
    };
  }, [jaLeu, registrarAcao]);
  // Volta para onde o usuário estava (onboarding, Perfil ou aquecimento no player).
  const voltar = () => (window.history.length > 1 ? nav(-1) : nav('/'));
  return (
    <main className="tela">
      <button type="button" className="btn btn--fantasma voltar" onClick={voltar}>
        <IconeVoltar /> Voltar
      </button>
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">Antes de treinar</p>
        <h1>Guia de segurança</h1>
      </header>
      <p className="aviso" role="note" data-aviso-guia>
        <strong>Importante:</strong> {guia.aviso}
      </p>
      <nav aria-label="Seções do guia">
        <ul className="chips" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {guia.secoes.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                className="chip"
                onClick={() => {
                  const alvo = document.getElementById(`guia-${s.id}`);
                  alvo?.scrollIntoView({ block: 'start' });
                  alvo?.focus({ preventScroll: true });
                }}
              >
                {s.titulo}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      {guia.secoes.map((s) => (
        <section
          key={s.id}
          id={`guia-${s.id}`}
          className="card pilha"
          tabIndex={-1}
          aria-labelledby={`guia-t-${s.id}`}
        >
          <h2 id={`guia-t-${s.id}`} className="h3">
            {s.titulo}
          </h2>
          {s.paragrafos.map((p) => (
            <p key={p}>{p}</p>
          ))}
          {s.lista && (
            <ul className="texto-lista">
              {s.lista.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
          {s.destaque && (
            <p className="aviso">
              <strong>{s.destaque}</strong>
            </p>
          )}
        </section>
      ))}
    </main>
  );
}
