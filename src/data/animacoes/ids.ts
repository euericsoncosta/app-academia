/** Exercícios que já têm animação (carregadas sob demanda). Mantido em sincronia por teste. */
export const IDS_ANIMADOS: readonly string[] = ['leg-press-45', 'supino-maquina', 'puxada-frontal'];

export function temAnimacao(exercicioId: string): boolean {
  return IDS_ANIMADOS.includes(exercicioId);
}
