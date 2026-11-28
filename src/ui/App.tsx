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
  const ehLab = loc.pathname.startsWith('/lab');
  if (!config.onboardingConcluido && loc.pathname !== '/onboarding' && !ehLab) {
    return <Navigate to="/onboarding" replace />;
  }
  const mostrarNav = !SEM_NAV.some((p) => loc.pathname.startsWith(p));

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
