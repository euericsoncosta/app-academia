/** Exercícios que já têm animação (carregadas sob demanda). Mantido em sincronia por teste. */
export const IDS_ANIMADOS: readonly string[] = [
  'abdominal-maquina',
  'cadeira-abdutora',
  'cadeira-adutora',
  'cadeira-extensora',
  'desenvolvimento-maquina',
  'elevacao-lateral-maquina',
  'leg-press-45',
  'mesa-flexora',
  'panturrilha-sentado',
  'puxada-frontal',
  'remada-baixa-polia',
  'remada-sentada-maquina',
  'rosca-biceps-maquina',
  'rosca-polia-baixa',
  'supino-maquina',
  'triceps-polia-corda',
  'voador-peck-deck',
];

export function temAnimacao(exercicioId: string): boolean {
  return IDS_ANIMADOS.includes(exercicioId);
}
