import { describe, expect, it } from 'vitest';
import { validarBackup } from './backup';
import { CONFIG_PADRAO } from './tipos';

const valido = {
  app: 'forja',
  versao: 1,
  exportadoEm: 1,
  config: { ...CONFIG_PADRAO, metaSemanal: 5 },
  sessoes: [{ id: 's', programaId: 'p', dia: 0, inicio: 1, fim: 2, duracaoSeg: 1 }],
  series: [{ sessaoId: 's', exercicioId: 'x', numero: 1, reps: 10, cargaKg: 20 }],
  sessaoAtiva: null,
};

describe('backup', () => {
  it('aceita backup válido', () => {
    const r = validarBackup(JSON.parse(JSON.stringify(valido)));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.backup.config.metaSemanal).toBe(5);
  });
  it('rejeita arquivo estranho, versão futura e dados quebrados', () => {
    expect(validarBackup({ foo: 1 }).ok).toBe(false);
    expect(validarBackup({ ...valido, versao: 99 }).ok).toBe(false);
    expect(validarBackup({ ...valido, series: [{ reps: 'dez' }] }).ok).toBe(false);
  });
  it('completa config faltante com padrão', () => {
    const r = validarBackup({ ...valido, config: { nivel: 'iniciante' } });
    expect(r.ok && r.backup.config.som).toBe(true);
  });
});
