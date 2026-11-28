import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { Config, EstadoPlayer, Sessao } from '../core';
import { atualizarConquistas, CONFIG_PADRAO } from '../core';
import { exercicio } from '../data';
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

/**
 * Avalia as conquistas pelo histórico e grava a config se algo mudou. Na primeira vez (config sem
 * conquistas iniciadas: 1ª abertura da v0.8.0, ou backup antigo importado) tudo vira retroativo.
 */
async function comConquistas(config: Config, sessoes: Sessao[]): Promise<Config> {
  const series = await repo.listarSeries();
  const { campos } = atualizarConquistas(
    config,
    {
      sessoes,
      series,
      grupoDe: (id) => exercicio(id)?.grupo,
      metaAtual: config.metaSemanal,
      guiaSinaisVistoEm: config.guiaSinaisVistoEm,
      exerciciosVistos: config.exerciciosVistos,
      semanasPerfeitas: config.semanasPerfeitas,
    },
    Date.now(),
  );
  const nova = { ...config, ...campos };
  if (JSON.stringify(nova) !== JSON.stringify(config)) await repo.salvarConfig(nova);
  return nova;
}

export function ProvedorApp({ children }: { children: ReactNode }) {
  const [carregado, setCarregado] = useState(false);
  const [config, setConfigEstado] = useState<Config>(CONFIG_PADRAO);
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [sessaoAtiva, setSessaoAtiva] = useState<EstadoPlayer | null>(null);
  // Referência sempre atual: gravações seguidas nunca partem de uma config velha.
  const atual = useRef<{ config: Config; sessoes: Sessao[] }>({
    config: CONFIG_PADRAO,
    sessoes: [],
  });
  const setConfig = useCallback((c: Config) => {
    atual.current.config = c;
    setConfigEstado(c);
  }, []);

  const aplicar = useCallback(
    async (d: Awaited<ReturnType<typeof carregar>>) => {
      const config = await comConquistas(d.config, d.sessoes);
      atual.current.sessoes = d.sessoes;
      setConfig(config);
      setSessoes(d.sessoes);
      setSessaoAtiva(d.sessaoAtiva);
      setCarregado(true);
    },
    [setConfig],
  );

  const recarregar = useCallback(async () => aplicar(await carregar()), [aplicar]);

  useEffect(() => {
    let vivo = true;
    void carregar().then((d) => {
      if (vivo) void aplicar(d);
    });
    return () => {
      vivo = false;
    };
  }, [aplicar]);

  const salvarConfig = useCallback(
    async (parcial: Partial<Config>, opcoes?: { depoisDeGravar?: boolean }) => {
      const nova = { ...atual.current.config, ...parcial };
      if (opcoes?.depoisDeGravar) {
        // Só some da tela depois de gravado (ex.: comemoração: fechar e fechar o app logo em
        // seguida não pode fazer a mesma conquista comemorar de novo).
        atual.current.config = nova;
        await repo.salvarConfig(nova);
        setConfig(nova);
        return;
      }
      setConfig(nova);
      await repo.salvarConfig(nova);
    },
    [setConfig],
  );

  /**
   * Registra uma ação fora do treino (guia lido, exercício visto) e avalia as conquistas.
   * Em fila: ações seguidas (abrir vários exercícios rápido) nunca perdem atualização.
   */
  const fila = useRef<Promise<void>>(Promise.resolve());
  const registrarAcao = useCallback(
    (mudanca: Partial<Config> | ((atual: Config) => Partial<Config>)) => {
      fila.current = fila.current.then(async () => {
        const c = atual.current.config;
        const base = { ...c, ...(typeof mudanca === 'function' ? mudanca(c) : mudanca) };
        atual.current.config = base;
        await repo.salvarConfig(base);
        setConfig(await comConquistas(base, atual.current.sessoes));
      });
      return fila.current;
    },
    [setConfig],
  );

  return (
    <Ctx.Provider
      value={{ carregado, config, sessoes, sessaoAtiva, salvarConfig, recarregar, registrarAcao }}
    >
      {children}
    </Ctx.Provider>
  );
}
