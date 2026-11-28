import { useLocation } from 'react-router-dom';
import { conquista } from '../../core';
import { vibracao } from '../../platform';
import { useApp } from '../contexto';
import { Bigorna } from '../svg/Bigorna';
import { Dialogo } from './Dialogo';
import { useEffect, useRef } from 'react';

/** Rotas onde a comemoração espera: no meio do treino e antes de concluir o onboarding. */
const ESPERA = ['/player', '/onboarding'];

/**
 * Comemora UMA conquista por vez, uma única vez cada (fila `comemorar` da config).
 * Sem som; vibração curta só se a vibração estiver ligada. A animação do mascote respeita
 * prefers-reduced-motion (CSS).
 */
export function Comemoracao() {
  const { config, salvarConfig } = useApp();
  const loc = useLocation();
  const id = config.comemorar[0];
  const visivel =
    !!id && config.onboardingConcluido && !ESPERA.some((r) => loc.pathname.startsWith(r));
  const vibrou = useRef<string | null>(null);
  useEffect(() => {
    if (visivel && id && vibrou.current !== id) {
      vibrou.current = id;
      if (config.vibracao) vibracao.vibrar([40]);
    }
  }, [visivel, id, config.vibracao]);
  if (!id) return null;
  const c = conquista(id);
  const fechar = () =>
    void salvarConfig({ comemorar: config.comemorar.slice(1) }, { depoisDeGravar: true });
  return (
    <Dialogo
      aberto={visivel}
      titulo="Conquista!"
      onFechar={fechar}
      acoes={
        <button className="btn btn--principal" onClick={fechar} autoFocus>
          Valeu
        </button>
      }
    >
      <div className="pilha centro comemoracao" data-comemoracao={id}>
        <div className="comemoracao__mascote">
          <Bigorna expressao="comemorando" tamanho={120} />
        </div>
        <p className="comemoracao__nome">{c.nome}</p>
        <p className="muted">{c.regra}</p>
      </div>
    </Dialogo>
  );
}
