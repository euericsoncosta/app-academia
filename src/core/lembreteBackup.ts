import type { Config } from './tipos';

export const DIAS_LEMBRETE_BACKUP = 14;
export const MIN_TREINOS_LEMBRETE = 5;
const DIA_MS = 86_400_000;

/**
 * Mostra o lembrete quando há pelo menos 5 treinos, nenhum backup nos últimos 14 dias
 * e o usuário não dispensou o aviso nos últimos 14 dias.
 */
export function deveLembrarBackup(
  totalTreinos: number,
  config: Pick<Config, 'ultimoBackup' | 'lembreteBackupAdiadoAte'>,
  agora: number,
): boolean {
  if (totalTreinos < MIN_TREINOS_LEMBRETE) return false;
  const janela = DIAS_LEMBRETE_BACKUP * DIA_MS;
  if (config.ultimoBackup !== null && agora - config.ultimoBackup < janela) return false;
  if (config.lembreteBackupAdiadoAte !== null && agora < config.lembreteBackupAdiadoAte)
    return false;
  return true;
}

/** Timestamp até quando o lembrete fica oculto ao ser dispensado. */
export function adiarLembreteBackup(agora: number): number {
  return agora + DIAS_LEMBRETE_BACKUP * DIA_MS;
}
