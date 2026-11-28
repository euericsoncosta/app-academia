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

/**
 * Projeção de cada segmento no plano da tela (cosseno do ângulo fora do plano), na ordem
 * [proximal, médio, extremidade]. 1 = no plano; 0 = apontando para o espectador;
 * negativo = o segmento cruzou para o outro lado (ex.: braços do voador vistos de frente).
 */
export type Projecao = [number, number, number];

export interface Braco {
  ombro: number;
  cotovelo: number;
  punho: number;
  proj?: Projecao;
}

export interface Perna {
  quadril: number;
  joelho: number;
  tornozelo: number;
  proj?: Projecao;
}

/** Lateral (padrão) ou frontal, com o rig espelhado no eixo da coluna. */
export type Vista = 'lateral' | 'frontal';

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
  | 'abdomen'
  | 'adutores';

export interface TemposFase {
  /** Segundos. */
  concentrica: number;
  pausaFim: number;
  excentrica: number;
  pausaInicio: number;
}

export interface PecaEquipamento {
  /** Nome do componente SVG da peça (estrutura, estofado, pilha, cabo, alavanca, pegada...). */
  peca: string;
  x?: number;
  y?: number;
  /** Pontos de peças lineares (estrutura, estofado). */
  pontos?: Vec[];
  /** Parâmetros numéricos livres (espessura, pivô, tipo de pegada...). */
  params?: Record<string, number>;
  /** Partes móveis acompanham este efetor... */
  segue?: Efetor;
  /** ...neste ponto preso ao segmento distal (antebraço/canela): ao longo e perpendicular. */
  ancora?: { ao?: number; perp?: number };
  /** Desenhada na frente do personagem. */
  frente?: boolean;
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
  /** O semiplano acompanha o deslocamento deste efetor (ex.: plataforma do leg press). */
  segue?: Efetor;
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
  setaLado: 1 | -1;
  /** Efetor usado na seta (padrão: primeiro trilho, senão a mão próxima). */
  setaEfetor?: Efetor;
  vista?: Vista;
  /** viewBox [x, y, largura, altura]; padrão 0 0 240 180. Exercícios em pé precisam de mais altura. */
  enquadramento?: [number, number, number, number];
  /** Exercícios em que mover o tronco É o movimento (abdominal). Exige justificativa. */
  colunaMovel?: { maxGraus: number; justificativa: string };
  /**
   * Exercícios em que o tronco inclina pelo quadril com a coluna neutra (agachamento, stiff,
   * elevação pélvica, barra fixa). Exige justificativa.
   */
  troncoInclina?: { maxGraus: number; justificativa: string };
}
