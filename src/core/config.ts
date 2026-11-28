import type { Config } from './tipos';
import { CONFIG_PADRAO, INCREMENTOS_PADRAO, VERSAO_SCHEMA } from './tipos';

/**
 * Normaliza uma config salva (de qualquer versão) para a atual.
 * Migração do aquecimento (até a v0.5.0 o padrão era desligado e não havia `incrementos`):
 * - `true` só podia ser escolha explícita: é mantido;
 * - `false` não dá para distinguir de "nunca mexeu": vira `null` (automático pelo nível).
 * A partir da v0.6.0, um `false` salvo junto com `incrementos` é escolha do usuário e é respeitado.
 */
export function normalizarConfig(salva: Partial<Config> | null | undefined): Config {
  const s = salva ?? {};
  const antiga = s.incrementos === undefined;
  const aquecimento =
    s.aquecimento === undefined || (antiga && s.aquecimento === false)
      ? null
      : (s.aquecimento as boolean | null);
  return {
    ...CONFIG_PADRAO,
    ...s,
    versao: VERSAO_SCHEMA,
    equipamentos: { ...CONFIG_PADRAO.equipamentos, ...(s.equipamentos ?? {}) },
    incrementos: { ...INCREMENTOS_PADRAO, ...(s.incrementos ?? {}) },
    aquecimento,
    conquistas: { ...(s.conquistas ?? {}) },
    semanasPerfeitas: [...(s.semanasPerfeitas ?? [])],
    comemorar: [...(s.comemorar ?? [])],
    exerciciosVistos: [...(s.exerciciosVistos ?? [])],
  };
}

/** Aquecimento efetivo: escolha do usuário ou, se automático, ligado só para Iniciante. */
export function aquecimentoAtivo(config: Pick<Config, 'aquecimento' | 'nivel'>): boolean {
  return config.aquecimento ?? config.nivel === 'iniciante';
}
