import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useApp } from '../contexto';

const INTERVALO_CHECAGEM_MS = 30 * 60 * 1000;

/**
 * Aviso de nova versão (registerType "prompt"). O service worker novo fica em espera
 * e só assume quando o usuário toca em ATUALIZAR. Nunca aparece com treino em andamento.
 */
export function AvisoAtualizacao() {
  const { sessaoAtiva } = useApp();
  const { pathname } = useLocation();
  const [dispensado, setDispensado] = useState(false);
  const registro = useRef<ServiceWorkerRegistration | undefined>(undefined);
  const {
    needRefresh: [precisaAtualizar],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, r) {
      registro.current = r;
    },
  });

  // Procura versão nova periodicamente e sempre que o app volta ao primeiro plano.
  useEffect(() => {
    const checar = () => {
      if (document.visibilityState === 'visible' && navigator.onLine)
        void registro.current?.update();
    };
    const id = window.setInterval(checar, INTERVALO_CHECAGEM_MS);
    document.addEventListener('visibilitychange', checar);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', checar);
    };
  }, []);

  const emTreino = !!sessaoAtiva || pathname.startsWith('/player');
  if (!precisaAtualizar || dispensado || emTreino) return null;

  return (
    <div className="aviso-atualizacao" role="status">
      <span className="cresce">Nova versão disponível.</span>
      <button className="btn btn--fantasma" onClick={() => setDispensado(true)}>
        Depois
      </button>
      <button
        className="btn btn--principal btn--compacto"
        onClick={() => updateServiceWorker(true)}
      >
        Atualizar
      </button>
    </div>
  );
}
