import { describe, expect, it } from 'vitest';
import { adiarLembreteBackup, deveLembrarBackup } from './lembreteBackup';

const DIA = 86_400_000;
const AGORA = 1_800_000_000_000;
const nunca = { ultimoBackup: null, lembreteBackupAdiadoAte: null };

describe('lembrete de backup', () => {
  it('só aparece a partir de 5 treinos', () => {
    expect(deveLembrarBackup(4, nunca, AGORA)).toBe(false);
    expect(deveLembrarBackup(5, nunca, AGORA)).toBe(true);
  });
  it('backup nos últimos 14 dias esconde; mais antigo mostra', () => {
    expect(deveLembrarBackup(9, { ...nunca, ultimoBackup: AGORA - 13 * DIA }, AGORA)).toBe(false);
    expect(deveLembrarBackup(9, { ...nunca, ultimoBackup: AGORA - 14 * DIA }, AGORA)).toBe(true);
  });
  it('dispensar esconde por 14 dias', () => {
    const ate = adiarLembreteBackup(AGORA);
    expect(deveLembrarBackup(9, { ...nunca, lembreteBackupAdiadoAte: ate }, AGORA + 13 * DIA)).toBe(
      false,
    );
    expect(deveLembrarBackup(9, { ...nunca, lembreteBackupAdiadoAte: ate }, AGORA + 14 * DIA)).toBe(
      true,
    );
  });
});
