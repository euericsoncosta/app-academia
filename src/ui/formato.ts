import { minutosExibidos } from '../core';

export function mmss(seg: number): string {
  const s = Math.max(0, Math.round(seg));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Duração de uma sessão registrada: abaixo de 1 minuto é "<1 min", nunca "0 min". */
export function duracaoSessao(seg: number): string {
  if (seg < 60) return `${minutosExibidos(seg)} min`;
  return duracaoHumana(seg);
}

export function duracaoHumana(seg: number): string {
  if (seg < 60) return `${Math.max(0, Math.round(seg))}s`;
  const min = Math.round(seg / 60);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)}h${String(min % 60).padStart(2, '0')}`;
}

const fmtKg = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const kg = (v: number) => `${fmtKg.format(v)} kg`;
export const numero = (v: number) => fmtKg.format(v);

export function dataCurta(ts: number): string {
  return new Date(ts).toLocaleDateString('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

export function saudacao(agora = new Date()): string {
  const h = agora.getHours();
  if (h < 12) return 'Bom dia.';
  if (h < 18) return 'Boa tarde.';
  return 'Boa noite.';
}

export function novoId(): string {
  return (
    crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  );
}
