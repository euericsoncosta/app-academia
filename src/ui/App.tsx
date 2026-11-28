import { lazy, Suspense, useEffect, useRef } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ProvedorApp } from './estado';
import { useApp } from './contexto';
import { NavInferior } from './components/NavInferior';
import { AvisoAtualizacao } from './components/AvisoAtualizacao';
import { Onboarding } from './telas/Onboarding';
import { Inicio } from './telas/Inicio';
import { Treinos } from './telas/Treinos';
import { Previa } from './telas/Previa';
import { Player } from './telas/Player';
import { Fim } from './telas/Fim';
import { Historico, HistoricoDetalhe } from './telas/Historico';
import { Perfil } from './telas/Perfil';
import { Exercicios, ExercicioDetalhe } from './telas/Exercicios';
import { Guia } from './telas/Guia';

const LabAnimacoes = lazy(() => import('./telas/LabAnimacoes'));

const SEM_NAV = ['/onboarding', '/player', '/fim', '/lab'];

function Rotas() {
  const { carregado, config, sessaoAtiva } = useApp();
  const loc = useLocation();
  const nav = useNavigate();
  const retomou = useRef(false);

  // Ao abrir o app com um treino pela metade, volta direto para o player.
  useEffect(() => {
    if (!carregado || retomou.current) return;
    retomou.current = true;
    if (sessaoAtiva && config.onboardingConcluido && loc.pathname === '/') nav('/player');
  }, [carregado, sessaoAtiva, config.onboardingConcluido, loc.pathname, nav]);

  if (!carregado) return null;
  // O lab e o guia de segurança abrem mesmo antes do onboarding (o guia tem link na 1ª tela).
  const livre = loc.pathname.startsWith('/lab') || loc.pathname === '/guia';
  if (!config.onboardingConcluido && loc.pathname !== '/onboarding' && !livre) {
    return <Navigate to="/onboarding" replace />;
  }
  const mostrarNav = config.onboardingConcluido && !SEM_NAV.some((p) => loc.pathname.startsWith(p));

  return (
    <>
      <Routes>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/" element={<Inicio />} />
        <Route path="/treinos" element={<Treinos />} />
        <Route path="/treino/:dia" element={<Previa />} />
        <Route path="/player" element={<Player />} />
        <Route path="/fim/:id" element={<Fim />} />
        <Route path="/historico" element={<Historico />} />
        <Route path="/historico/:id" element={<HistoricoDetalhe />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/exercicios" element={<Exercicios />} />
        <Route path="/exercicios/:id" element={<ExercicioDetalhe />} />
        <Route path="/guia" element={<Guia />} />
        <Route
          path="/lab/animacoes"
          element={
            <Suspense fallback={null}>
              <LabAnimacoes />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {mostrarNav && <NavInferior />}
      <AvisoAtualizacao />
    </>
  );
}

export function App() {
  return (
    <HashRouter>
      <ProvedorApp>
        <Rotas />
      </ProvedorApp>
    </HashRouter>
  );
}
