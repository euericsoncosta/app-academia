export type Nivel = 'iniciante' | 'intermediario' | 'avancado';

export type GrupoMuscular =
  | 'peito'
  | 'costas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'panturrilha'
  | 'abdomen';

/** Músculos citados na biblioteca (os principais coincidem com os destacados na animação). */
export type Musculo =
  | 'peitoral'
  | 'deltoide'
  | 'triceps'
  | 'dorsal'
  | 'trapezio'
  | 'biceps'
  | 'antebraco'
  | 'quadriceps'
  | 'posterior'
  | 'gluteos'
  | 'adutores'
  | 'panturrilha'
  | 'abdomen'
  | 'lombar';

/** Categorias de equipamento que o usuário marca como disponíveis no Perfil. */
export type Equipamento = 'maquinas' | 'polia' | 'halteres' | 'barra' | 'barraFixa';

export const EQUIPAMENTOS: readonly Equipamento[] = [
  'maquinas',
  'polia',
  'halteres',
  'barra',
  'barraFixa',
];

export type EquipamentoDisponivel = Record<Equipamento, boolean>;

export interface Exercicio {
  id: string;
  nome: string;
  grupo: GrupoMuscular;
  nivel: Nivel;
  /** Descrição livre do aparelho (texto exibido). */
  equipamento: string;
  /** Precisa de QUALQUER um destes; vazio = peso corporal (sempre disponível). */
  requer: Equipamento[];
  instrucoes: string[];
  dica: string;
  /** Músculos principais (os mesmos que a animação destaca). */
  musculos: Musculo[];
  /** Músculos que ajudam/estabilizam. */
  auxiliares: Musculo[];
  /** Como respirar, em uma frase. */
  respiracao: string;
  /** Três erros comuns, em frases curtas. */
  erros: string[];
  /** Chave da ilustração. Na Fase 1 é o próprio grupo muscular. */
  ilustracao: string;
}

export interface ItemTreino {
  exercicioId: string;
  series: number;
  /** Repetições alvo: número fixo ou faixa [mín, máx]. */
  reps?: number | [number, number];
  /** Exercícios por tempo (prancha etc.). */
  tempoSeg?: number;
  descansoSeg: number;
  /** Item de aquecimento: cronometrado, fora das séries e do volume. */
  aquecimento?: boolean;
}

export interface DiaPrograma {
  titulo: string;
  foco: string;
  /** Frase curta para a tela inicial, ex.: "Hoje é dia de perna." */
  chamada: string;
  itens: ItemTreino[];
}

export interface Programa {
  id: string;
  nome: string;
  nivel: Nivel;
  diasPorSemana: number;
  dias: DiaPrograma[];
}

export interface Sessao {
  id: string;
  programaId: string;
  /** Índice do dia dentro do programa. */
  dia: number;
  inicio: number;
  fim: number;
  duracaoSeg: number;
  /** Meta semanal vigente quando o treino foi feito (v0.8.0+; antes, vale a meta atual). */
  metaSemanal?: number;
  /** Aquecimento do treino: feito até o fim, pulado, ou ausente (treino sem aquecimento). */
  aquecimento?: 'completo' | 'pulado';
  /** Decisões sobre sugestões de carga tomadas neste treino. */
  decisoesCarga?: DecisaoCarga[];
}

export interface DecisaoCarga {
  exercicioId: string;
  tipo: 'subir' | 'manter' | 'reduzir';
  aceita: boolean;
}

export type IdConquista =
  | 'primeira-faisca'
  | 'semana-perfeita'
  | 'ritmo-de-forja'
  | 'tecnica-primeiro'
  | 'leitor-atento'
  | 'carga-honesta'
  | 'primeiro-degrau'
  | 'explorador'
  | 'volta-por-cima';

export interface ConquistaObtida {
  /** Quando a condição foi cumprida (para as retroativas, a data do treino que a cumpriu). */
  em: number;
  /** Calculada do histórico na primeira abertura da v0.8.0: marcada sem comemoração. */
  retroativa: boolean;
}

export interface SerieRegistrada {
  sessaoId: string;
  exercicioId: string;
  numero: number;
  reps: number;
  cargaKg: number;
  /**
   * Faixa de repetições alvo VIGENTE quando a série foi feita (schema 2). Gráficos e progressão
   * usam esta faixa, nunca a da divisão atual: mudar nível/meta não altera o passado.
   */
  repsMin?: number;
  repsMax?: number;
  /** A faixa foi preenchida pela migração (série gravada antes do schema 2), não no treino. */
  faixaInferida?: boolean;
}

export interface Config {
  versao: number;
  onboardingConcluido: boolean;
  nivel: Nivel;
  metaSemanal: number;
  som: boolean;
  vibracao: boolean;
  voz: boolean;
  /** Segundos somados (ou subtraídos) a todo descanso. */
  ajusteDescanso: number;
  /** Timestamp do último backup exportado (null = nunca). */
  ultimoBackup: number | null;
  /** Lembrete de backup dispensado até este timestamp. */
  lembreteBackupAdiadoAte: number | null;
  equipamentos: EquipamentoDisponivel;
  /**
   * Incluir aquecimento antes do primeiro exercício de força.
   * null = automático pelo nível (ligado no Iniciante, desligado nos demais); boolean = escolha do usuário.
   */
  aquecimento: boolean | null;
  /** Incremento de carga sugerido por tipo de equipamento (kg). */
  incrementos: Incrementos;
  /** Conquistas já obtidas (nunca são desfeitas). */
  conquistas: Partial<Record<IdConquista, ConquistaObtida>>;
  /** Inícios (segunda 00:00) das semanas perfeitas já reconhecidas (nunca são desfeitas). */
  semanasPerfeitas: number[];
  /** false até a 1ª avaliação (retroativa) das conquistas nesta config. */
  conquistasIniciadas: boolean;
  /** Aviso "Você já tinha X conquistas" ainda não visto (null = nada a mostrar). */
  avisoRetroativo: number | null;
  /** Conquistas obtidas e ainda não comemoradas (fila; cada uma comemora uma vez). */
  comemorar: IdConquista[];
  /** Quando "Sinais para parar" ficou 3 s visível no guia. */
  guiaSinaisVistoEm: number | null;
  /** Exercícios cujo detalhe foi aberto na biblioteca (ids únicos). */
  exerciciosVistos: string[];
}

/** Categoria de carga de um exercício, para a progressão. */
export type CategoriaCarga = 'maquina' | 'barra' | 'halteres';

export type Incrementos = Record<CategoriaCarga, number>;

export const INCREMENTOS_PADRAO: Incrementos = { maquina: 5, barra: 2.5, halteres: 2 };

/** 1: até a v0.6.0. 2: séries com a faixa de repetições gravada (repsMin/repsMax). */
export const VERSAO_SCHEMA = 2;

export const CONFIG_PADRAO: Config = {
  versao: VERSAO_SCHEMA,
  onboardingConcluido: false,
  nivel: 'iniciante',
  metaSemanal: 3,
  som: true,
  vibracao: true,
  voz: false,
  ajusteDescanso: 0,
  ultimoBackup: null,
  lembreteBackupAdiadoAte: null,
  equipamentos: { maquinas: true, polia: true, halteres: true, barra: true, barraFixa: true },
  aquecimento: null,
  incrementos: { maquina: 5, barra: 2.5, halteres: 2 },
  conquistas: {},
  semanasPerfeitas: [],
  conquistasIniciadas: false,
  avisoRetroativo: null,
  comemorar: [],
  guiaSinaisVistoEm: null,
  exerciciosVistos: [],
};
