/**
 * Rig 2D em vista lateral (personagem olhando para a direita, eixo y para baixo, como no SVG).
 *
 * Convenção de ângulos (graus, sentido horário na tela, como `rotate()` do SVG):
 * - `tronco` é ABSOLUTO: 0 = apontando para a direita, -90 = vertical para cima.
 * - Todas as outras articulações são RELATIVAS ao segmento pai.
 *   Ex.: em pé, quadril = 180 (coxa para baixo), joelho = 0, tornozelo = -90 (pé para a frente).
 *   Joelho flexiona com valores positivos; cotovelo flexiona com valores negativos.
 */
export type Vec = [number, number];

export interface Braco {
  ombro: number;
  cotovelo: number;
  punho: number;
}

export interface Perna {
  quadril: number;
  joelho: number;
  tornozelo: number;
}

export interface Pose {
  /** Centro do quadril, em coordenadas do palco. */
  raiz: Vec;
  tronco: number;
  cabeca: number;
  bracoProx: Braco;
  bracoDist: Braco;
  pernaProx: Perna;
  pernaDist: Perna;
}

/** Ponto que pode ser preso a um trilho (pega, plataforma) e seguido por peças do equipamento. */
export type Efetor = 'maoProx' | 'maoDist' | 'peProx' | 'peDist';

export type Musculo =
  | 'peitoral'
  | 'dorsal'
  | 'deltoide'
  | 'biceps'
  | 'triceps'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'panturrilha'
  | 'abdomen';

export interface TemposFase {
  /** Segundos. */
  concentrica: number;
  pausaFim: number;
  excentrica: number;
  pausaInicio: number;
}

export interface PecaEquipamento {
  /** Nome do componente SVG da peça (banco, legPress, polia, ...). */
  peca: string;
  x: number;
  y: number;
  /** Parâmetros livres da peça (ângulo do encosto, altura etc.). */
  params?: Record<string, number>;
  /** Partes móveis da peça acompanham este efetor. */
  segue?: Efetor;
}

/** Semiplano proibido: nenhuma articulação pode cruzar a reta a→b para o lado `lado` (±1). */
export interface Colisor {
  nome: string;
  a: Vec;
  b: Vec;
  /** Lado proibido: sinal do produto vetorial (b-a)×(p-a). */
  ladoProibido: 1 | -1;
  /** Folga mínima em unidades do palco. */
  folga?: number;
  /** Articulações verificadas (padrão: todas). */
  pontos?: PontoRig[];
}

export type PontoRig =
  | 'quadril'
  | 'ombro'
  | 'cabeca'
  | 'cotoveloProx'
  | 'cotoveloDist'
  | 'maoProx'
  | 'maoDist'
  | 'joelhoProx'
  | 'joelhoDist'
  | 'tornozeloProx'
  | 'tornozeloDist';

export interface AnimacaoExercicio {
  id: string;
  /** Texto do aria-label: o movimento em uma frase. */
  descricao: string;
  musculos: Musculo[];
  equipamento: PecaEquipamento[];
  /** Ordem da fase concêntrica: poses[0] → poses[n-1]. A excêntrica volta. */
  poses: Pose[];
  /** Efetores que andam em linha reta entre a primeira e a última pose (cinemática inversa). */
  trilhos: Efetor[];
  tempos: TemposFase;
  colisores?: Colisor[];
  /** Lado da seta de movimento (modo de movimento reduzido) em relação à trajetória: 1 ou -1. */
  setaLado?: 1 | -1;
}
