import { suavizar } from './interpolacao';
import type { TemposFase } from './tipos';

export type FaseMovimento = 'concentrica' | 'pausaFim' | 'excentrica' | 'pausaInicio';

export interface EstadoAnimacao {
  fase: FaseMovimento;
  /** Progresso ao longo das poses (0 = pose inicial, 1 = pose final), já com easing. */
  u: number;
  /** 0..1: intensidade do destaque do músculo (pulsa na concêntrica). */
  pulso: number;
}

/** Ciclo padrão: concêntrica 1,2 s · pausa 0,3 s · excêntrica 2 s · pausa 0,5 s. */
export const TEMPOS_PADRAO: TemposFase = {
  concentrica: 1.2,
  pausaFim: 0.3,
  excentrica: 2,
  pausaInicio: 0.5,
};

export function duracaoCiclo(t: TemposFase): number {
  return t.concentrica + t.pausaFim + t.excentrica + t.pausaInicio;
}

const PULSO_BASE = 0.35;

/** Estado da animação em `seg` segundos (em loop). */
export function estadoNoTempo(t: TemposFase, seg: number): EstadoAnimacao {
  const ciclo = duracaoCiclo(t);
  let s = ((seg % ciclo) + ciclo) % ciclo;
  if (s < t.concentrica) {
    const f = s / t.concentrica;
    return {
      fase: 'concentrica',
      u: suavizar(f),
      pulso: PULSO_BASE + (1 - PULSO_BASE) * Math.sin(Math.PI * f),
    };
  }
  s -= t.concentrica;
  if (s < t.pausaFim) return { fase: 'pausaFim', u: 1, pulso: PULSO_BASE };
  s -= t.pausaFim;
  if (s < t.excentrica)
    return { fase: 'excentrica', u: 1 - suavizar(s / t.excentrica), pulso: PULSO_BASE };
  return { fase: 'pausaInicio', u: 0, pulso: PULSO_BASE };
}
