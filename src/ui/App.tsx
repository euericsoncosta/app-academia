import { lazy, Suspense, useEffect, useRef } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ProvedorApp } from './estado';
import { useApp } from './contexto';
import { NavInferior } from './components/NavInferior';
import { AvisoAtualizacao } from './components/AvisoAtualizacao';
import { Inicio } from './telas/Inicio';
import { Treinos } from './telas/Treinos';
// Telas de consulta carregadas sob demanda (ficam no precache do PWA, funcionam offline).
const Exercicios = lazy(() =>
  import('./telas/Exercicios').then((m) => ({ default: m.Exercicios })),
);
const ExercicioDetalhe = lazy(() =>
  import('./telas/Exercicios').then((m) => ({ default: m.ExercicioDetalhe })),
);
// Onboarding (1º uso), prévia, player e fim também sob demanda: fora do chunk principal.
const Onboarding = lazy(() =>
  import('./telas/Onboarding').then((m) => ({ default: m.Onboarding })),
);
const Previa = lazy(() => import('./telas/Previa').then((m) => ({ default: m.Previa })));
const Player = lazy(() => import('./telas/Player').then((m) => ({ default: m.Player })));
const Fim = lazy(() => import('./telas/Fim').then((m) => ({ default: m.Fim })));
const Historico = lazy(() => import('./telas/Historico').then((m) => ({ default: m.Historico })));
const HistoricoDetalhe = lazy(() =>
  import('./telas/Historico').then((m) => ({ default: m.HistoricoDetalhe })),
);
const Perfil = lazy(() => import('./telas/Perfil').then((m) => ({ default: m.Perfil })));
const Guia = lazy(() => import('./telas/Guia').then((m) => ({ default: m.Guia })));
const Conquistas = lazy(() =>
  import('./telas/Conquistas').then((m) => ({ default: m.Conquistas })),
);
import { Comemoracao } from './components/Comemoracao';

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
        <Route
          path="/onboarding"
          element={
            <Suspense fallback={null}>
              <Onboarding />
            </Suspense>
          }
        />
        <Route path="/" element={<Inicio />} />
        <Route path="/treinos" element={<Treinos />} />
        <Route
          path="/treino/:dia"
          element={
            <Suspense fallback={null}>
              <Previa />
            </Suspense>
          }
        />
        <Route
          path="/player"
          element={
            <Suspense fallback={null}>
              <Player />
            </Suspense>
          }
        />
        <Route
          path="/fim/:id"
          element={
            <Suspense fallback={null}>
              <Fim />
            </Suspense>
          }
        />
        <Route
          path="/historico"
          element={
            <Suspense fallback={null}>
              <Historico />
            </Suspense>
          }
        />
        <Route
          path="/historico/:id"
          element={
            <Suspense fallback={null}>
              <HistoricoDetalhe />
            </Suspense>
          }
        />
        <Route
          path="/perfil"
          element={
            <Suspense fallback={null}>
              <Perfil />
            </Suspense>
          }
        />
        <Route
          path="/exercicios"
          element={
            <Suspense fallback={null}>
              <Exercicios />
            </Suspense>
          }
        />
        <Route
          path="/exercicios/:id"
          element={
            <Suspense fallback={null}>
              <ExercicioDetalhe />
            </Suspense>
          }
        />
        <Route
          path="/guia"
          element={
            <Suspense fallback={null}>
              <Guia />
            </Suspense>
          }
        />
        <Route
          path="/conquistas"
          element={
            <Suspense fallback={null}>
              <Conquistas />
            </Suspense>
          }
        />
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
      <Comemoracao />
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
