import type { Backup, Config, EstadoPlayer, Sessao, SerieRegistrada } from '../core';

/**
 * Contrato de persistência. A UI só conhece esta interface.
 * Web: DexieRepositorio (IndexedDB). Móvel: implementar com expo-sqlite.
 */
export interface Repositorio {
  obterConfig(): Promise<Config>;
  salvarConfig(config: Config): Promise<void>;

  salvarSessao(sessao: Sessao, series: SerieRegistrada[]): Promise<void>;
  listarSessoes(): Promise<Sessao[]>;
  listarSeries(): Promise<SerieRegistrada[]>;
  obterSessao(id: string): Promise<{ sessao: Sessao; series: SerieRegistrada[] } | null>;
  /** Séries da sessão mais recente em que o exercício foi feito. */
  obterUltimasCargas(exercicioId: string): Promise<SerieRegistrada[]>;

  obterSessaoAtiva(): Promise<EstadoPlayer | null>;
  salvarSessaoAtiva(estado: EstadoPlayer): Promise<void>;
  limparSessaoAtiva(): Promise<void>;

  exportar(): Promise<Backup>;
  importar(backup: Backup): Promise<void>;
  apagarTudo(): Promise<void>;
}
