import { useCallback, useEffect, useState, type ReactNode } from 'react';
import type { Config, EstadoPlayer, Sessao } from '../core';
import { CONFIG_PADRAO } from '../core';
import { repo } from '../storage';
import { Ctx } from './contexto';

async function carregar() {
  const [config, sessoes, sessaoAtiva] = await Promise.all([
    repo.obterConfig(),
    repo.listarSessoes(),
    repo.obterSessaoAtiva(),
  ]);
  return { config, sessoes, sessaoAtiva };
}

export function ProvedorApp({ children }: { children: ReactNode }) {
  const [carregado, setCarregado] = useState(false);
  const [config, setConfig] = useState<Config>(CONFIG_PADRAO);
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [sessaoAtiva, setSessaoAtiva] = useState<EstadoPlayer | null>(null);

  const aplicar = useCallback((d: Awaited<ReturnType<typeof carregar>>) => {
    setConfig(d.config);
    setSessoes(d.sessoes);
    setSessaoAtiva(d.sessaoAtiva);
    setCarregado(true);
  }, []);

  const recarregar = useCallback(async () => aplicar(await carregar()), [aplicar]);

  useEffect(() => {
    let vivo = true;
    void carregar().then((d) => vivo && aplicar(d));
    return () => {
      vivo = false;
    };
  }, [aplicar]);

  const salvarConfig = useCallback(
    async (parcial: Partial<Config>) => {
      const nova = { ...config, ...parcial };
      setConfig(nova);
      await repo.salvarConfig(nova);
    },
    [config],
  );

  return (
    <Ctx.Provider value={{ carregado, config, sessoes, sessaoAtiva, salvarConfig, recarregar }}>
      {children}
    </Ctx.Provider>
  );
}
