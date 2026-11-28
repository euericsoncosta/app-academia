import { repo } from '../storage';

/** Baixa o backup em JSON e devolve o número de treinos exportados. */
export async function exportarBackup(): Promise<number> {
  const b = await repo.exportar();
  const blob = new Blob([JSON.stringify(b, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `forja-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return b.sessoes.length;
}
