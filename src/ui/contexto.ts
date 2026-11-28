import { createContext, useContext } from 'react';
import type { Config, EstadoPlayer, Sessao } from '../core';

export interface EstadoApp {
  carregado: boolean;
  config: Config;
  sessoes: Sessao[];
  sessaoAtiva: EstadoPlayer | null;
  salvarConfig(parcial: Partial<Config>): Promise<void>;
  recarregar(): Promise<void>;
}

export const Ctx = createContext<EstadoApp | null>(null);

export function useApp(): EstadoApp {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp fora do ProvedorApp');
  return v;
}
