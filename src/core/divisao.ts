/**
 * Divisão de treino gerada a partir do nível, da meta semanal e do equipamento disponível.
 * Rotação A/B/C...: o próximo treino é sempre o seguinte da sequência (ver `indiceTreinoDoDia`),
 * independente do dia da semana.
 */
import type {
  TipoDivisao,
  GrupoMuscular,
  PadraoMovimento,
  DiaPrograma,
  Equipamento,
  EquipamentoDisponivel,
  Exercicio,
  ItemTreino,
  Nivel,
  Programa,
} from './tipos';
import { EQUIPAMENTOS } from './tipos';

export type { TipoDivisao } from './tipos';

export interface ModeloDivisao {
  nome: string;
  descricao: string;
  dias: DiaPrograma[];
}

/** Modelos por nível e tipo (src/data/divisoes.json). */
export type Modelos = Record<Nivel, Record<TipoDivisao, ModeloDivisao>>;

/**
 * Divisão LEGADA (até a v0.8.0, sem escolha): meta 2 → corpo inteiro A/B; 3, 5 e 6 → ABC;
 * 4 → superior/inferior. Usada para manter usuários existentes na divisão que já usavam.
 */
export function tipoDivisao(metaSemanal: number): TipoDivisao {
  if (metaSemanal <= 2) return 'ab';
  if (metaSemanal === 4) return 'ul';
  return 'abc';
}

export const TODO_EQUIPAMENTO: EquipamentoDisponivel = {
  maquinas: true,
  polia: true,
  halteres: true,
  barra: true,
  barraFixa: true,
};

export function disponivel(ex: Exercicio, equip: EquipamentoDisponivel): boolean {
  return ex.requer.length === 0 || ex.requer.some((e) => equip[e]);
}

const ORDEM_NIVEL: Record<Nivel, number> = { iniciante: 0, intermediario: 1, avancado: 2 };
const acima = (n: Nivel): Nivel => (n === 'iniciante' ? 'intermediario' : 'avancado');

/**
 * Alternativas a um exercício: mesmo grupo muscular, com equipamento disponível, nível até o do
 * usuário (quando informado), ordenadas pelo nível mais próximo do original.
 */
export function alternativas(
  exercicioId: string,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel,
  nivelUsuario?: Nivel,
): Exercicio[] {
  const original = catalogo.find((e) => e.id === exercicioId);
  if (!original) return [];
  const teto = nivelUsuario ? ORDEM_NIVEL[nivelUsuario] : 2;
  return catalogo
    .filter(
      (e) =>
        e.id !== exercicioId &&
        e.grupo === original.grupo &&
        disponivel(e, equip) &&
        ORDEM_NIVEL[e.nivel] <= teto,
    )
    .sort(
      (a, b) =>
        Math.abs(ORDEM_NIVEL[a.nivel] - ORDEM_NIVEL[original.nivel]) -
          Math.abs(ORDEM_NIVEL[b.nivel] - ORDEM_NIVEL[original.nivel]) ||
        a.nome.localeCompare(b.nome),
    );
}

/**
 * Regra única das alternativas mostradas ao usuário (troca no player e detalhe na biblioteca):
 * até o nível dele; se não houver nenhuma, aceita qualquer nível.
 */
export function alternativasParaUsuario(
  exercicioId: string,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel,
  nivelUsuario: Nivel,
): Exercicio[] {
  const noNivel = alternativas(exercicioId, catalogo, equip, nivelUsuario);
  return noNivel.length ? noNivel : alternativas(exercicioId, catalogo, equip);
}

/** Ajusta um dia ao equipamento: troca o que não está disponível por uma alternativa ou remove. */
function adaptarDia(
  dia: DiaPrograma,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel,
  nivel: Nivel,
): DiaPrograma {
  const usados = new Set<string>();
  const itens: ItemTreino[] = [];
  for (const item of dia.itens) {
    const ex = catalogo.find((e) => e.id === item.exercicioId);
    if (!ex) continue;
    let escolhido: Exercicio | undefined =
      disponivel(ex, equip) && !usados.has(ex.id) ? ex : undefined;
    escolhido ??= alternativas(ex.id, catalogo, equip, nivel).find((a) => !usados.has(a.id));
    // Sem alternativa no nível do usuário: aceita no máximo um nível acima (carga leve, mesma técnica básica).
    escolhido ??= alternativas(ex.id, catalogo, equip, acima(nivel)).find((a) => !usados.has(a.id));
    if (!escolhido) continue;
    usados.add(escolhido.id);
    itens.push({ ...item, exercicioId: escolhido.id });
  }
  return { ...dia, itens };
}

export function idPrograma(nivel: Nivel, tipo: TipoDivisao): string {
  return `${nivel}-${tipo}`;
}

// ---------------------------------------------------------------- divisões à escolha

/** Divisões oferecidas por meta; a primeira é a RECOMENDADA. */
export const DIVISOES_POR_META: Readonly<Record<number, readonly TipoDivisao[]>> = {
  2: ['ab'],
  3: ['ab', 'abc', 'ulf'],
  4: ['ul', 'abcd'],
  5: ['ulppl', 'abc'],
  6: ['ppl2', 'abc'],
};

export function divisoesDaMeta(meta: number): readonly TipoDivisao[] {
  return DIVISOES_POR_META[Math.min(6, Math.max(2, meta))]!;
}

export function divisaoRecomendada(meta: number): TipoDivisao {
  return divisoesDaMeta(meta)[0]!;
}

/** Divisão em uso: a escolhida, se existir para a meta; senão a recomendada. */
export function divisaoEfetiva(config: { divisao: TipoDivisao | null; metaSemanal: number }) {
  const opcoes = divisoesDaMeta(config.metaSemanal);
  return config.divisao && opcoes.includes(config.divisao)
    ? config.divisao
    : divisaoRecomendada(config.metaSemanal);
}

// ---------------------------------------------------------------- principais × acessórios

/** Padrões multiarticulares: o exercício é PRINCIPAL (fixo); os demais são acessórios (variam). */
export const PADROES_PRINCIPAIS: readonly PadraoMovimento[] = [
  'empurrar-horizontal',
  'empurrar-vertical',
  'puxar-horizontal',
  'puxar-vertical',
  'agachar',
  'dobradica-quadril',
];

export function ehPrincipal(ex: Pick<Exercicio, 'padrao'>): boolean {
  return PADROES_PRINCIPAIS.includes(ex.padrao);
}

/**
 * Variação de um acessório: alternativas do MESMO grupo e do MESMO padrão de movimento
 * (`alternativasParaUsuario` + filtro de padrão), em ordem estável; a variação n pega a posição
 * n da lista que começa pelo próprio exercício. Principais nunca mudam.
 */
export function variarExercicio(
  ex: Exercicio,
  variacao: number,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel,
  nivel: Nivel,
  usados: ReadonlySet<string>,
): Exercicio {
  if (variacao <= 0 || ehPrincipal(ex)) return ex;
  const candidatos = [
    ex,
    ...alternativasParaUsuario(ex.id, catalogo, equip, nivel).filter(
      (a) => a.padrao === ex.padrao && !usados.has(a.id),
    ),
  ];
  return candidatos[variacao % candidatos.length]!;
}

function variarDia(
  dia: DiaPrograma,
  variacao: number,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel,
  nivel: Nivel,
): DiaPrograma {
  const v = variacao + (dia.variar ?? 0);
  if (v <= 0) return dia;
  const usados = new Set(dia.itens.map((i) => i.exercicioId));
  const itens = dia.itens.map((item) => {
    const ex = catalogo.find((e) => e.id === item.exercicioId);
    if (!ex) return item;
    const novo = variarExercicio(ex, v, catalogo, equip, nivel, usados);
    if (novo.id === ex.id) return item;
    usados.add(novo.id);
    return { ...item, exercicioId: novo.id };
  });
  return { ...dia, itens };
}

// ---------------------------------------------------------------- volume semanal

/** Grupos que precisam de estímulo direto toda semana. Os demais recebem trabalho indireto. */
export const GRUPOS_PRINCIPAIS: readonly GrupoMuscular[] = [
  'peito',
  'costas',
  'ombros',
  'quadriceps',
  'posterior',
];
export const GRUPOS: readonly GrupoMuscular[] = [
  'peito',
  'costas',
  'ombros',
  'biceps',
  'triceps',
  'quadriceps',
  'posterior',
  'gluteos',
  'panturrilha',
  'abdomen',
];

/**
 * Faixas conservadoras de séries SEMANAIS por grupo (contando o grupo principal de cada exercício).
 * Mínimo 3 nos grupos principais (um exercício de 3 séries por semana); máximo menor no iniciante.
 * Os grupos menores têm mínimo 0 porque recebem trabalho indireto dos multiarticulares.
 */
export const FAIXAS_VOLUME: Readonly<
  Record<Nivel, { principal: [number, number]; secundario: [number, number] }>
> = {
  iniciante: { principal: [3, 10], secundario: [0, 6] },
  intermediario: { principal: [3, 14], secundario: [0, 9] },
  avancado: { principal: [3, 18], secundario: [0, 12] },
};

export function faixaVolume(nivel: Nivel, grupo: GrupoMuscular): [number, number] {
  const f = FAIXAS_VOLUME[nivel];
  return GRUPOS_PRINCIPAIS.includes(grupo) ? f.principal : f.secundario;
}

/** Séries por semana de cada grupo: soma do ciclo × meta ÷ treinos no ciclo (média semanal). */
export function volumeSemanal(
  dias: readonly DiaPrograma[],
  meta: number,
  grupoDe: (exercicioId: string) => GrupoMuscular | undefined,
): Record<GrupoMuscular, number> {
  const v = Object.fromEntries(GRUPOS.map((g) => [g, 0])) as Record<GrupoMuscular, number>;
  if (dias.length === 0) return v;
  for (const d of dias)
    for (const i of d.itens) {
      if (i.aquecimento) continue;
      const g = grupoDe(i.exercicioId);
      if (g) v[g] += i.series;
    }
  for (const g of GRUPOS) v[g] = Math.round(((v[g] * meta) / dias.length) * 10) / 10;
  return v;
}

const MIN_SERIES = 2;

/**
 * Mantém cada grupo abaixo do teto da faixa do nível: primeiro tira 1 série dos acessórios,
 * depois dos principais (nunca abaixo de 2), então remove acessórios e, por último, um principal
 * repetido do mesmo grupo no mesmo dia. Todo dia mantém ao menos 1 principal de cada grupo seu.
 * Mais treinos na semana não significam mais volume: as sessões ficam mais curtas.
 */
export function ajustarVolume(
  dias: readonly DiaPrograma[],
  meta: number,
  nivel: Nivel,
  catalogo: readonly Exercicio[],
): DiaPrograma[] {
  const porId = new Map(catalogo.map((e) => [e.id, e]));
  const grupoDe = (id: string) => porId.get(id)?.grupo;
  const res = dias.map((d) => ({ ...d, itens: d.itens.map((i) => ({ ...i })) }));
  for (const g of GRUPOS) {
    const teto = faixaVolume(nivel, g)[1];
    const doGrupo = () =>
      res.flatMap((d) =>
        d.itens
          .filter((i) => !i.aquecimento && grupoDe(i.exercicioId) === g)
          .map((i) => ({ d, i, principal: ehPrincipal(porId.get(i.exercicioId)!) })),
      );
    for (let guarda = 0; guarda < 200 && volumeSemanal(res, meta, grupoDe)[g] > teto; guarda++) {
      const itens = doGrupo();
      // acessórios primeiro, o de mais séries primeiro; depois principais
      const reduzivel =
        itens
          .filter((x) => !x.principal && x.i.series > MIN_SERIES)
          .sort((a, b) => b.i.series - a.i.series)[0] ??
        itens
          .filter((x) => x.principal && x.i.series > MIN_SERIES)
          .sort((a, b) => b.i.series - a.i.series)[0];
      if (reduzivel) {
        reduzivel.i.series--;
        continue;
      }
      // Remove um acessório; sem acessório, um principal REPETIDO do grupo no mesmo dia
      // (cada dia mantém pelo menos 1 principal de cada grupo que treina).
      const repetido = itens.filter(
        (x) => x.principal && itens.filter((y) => y.d === x.d && y.principal).length > 1,
      );
      const sai = itens.filter((x) => !x.principal).pop() ?? repetido.pop();
      if (!sai) break;
      sai.d.itens = sai.d.itens.filter((i) => i !== sai.i);
    }
  }
  return res;
}

/** Quantas vezes por semana cada grupo principal é treinado (mín. e máx. entre eles). */
export function frequenciaSemanal(
  dias: readonly DiaPrograma[],
  meta: number,
  grupoDe: (exercicioId: string) => GrupoMuscular | undefined,
): [number, number] {
  const f = GRUPOS_PRINCIPAIS.map((g) => {
    const n = dias.filter((d) => d.itens.some((i) => grupoDe(i.exercicioId) === g)).length;
    return dias.length ? (n * meta) / dias.length : 0;
  });
  return [Math.min(...f), Math.max(...f)];
}

export interface OpcoesDivisao {
  /** Divisão; sem ela, a legada da meta (comportamento até a v0.8.0). */
  tipo?: TipoDivisao;
  variacao?: number;
}

/**
 * Programa da rotina do usuário. Ordem: variação dos acessórios → equipamento → teto de volume.
 * Ids estáveis (`nivel-tipo`): `iniciante-abc` continua o mesmo de antes.
 */
export function gerarDivisao(
  nivel: Nivel,
  metaSemanal: number,
  modelos: Modelos,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel = TODO_EQUIPAMENTO,
  opcoes: OpcoesDivisao = {},
): Programa {
  const tipo = opcoes.tipo ?? tipoDivisao(metaSemanal);
  const modelo = modelos[nivel][tipo];
  const dias = modelo.dias
    .map((d) => variarDia(d, opcoes.variacao ?? 0, catalogo, equip, nivel))
    .map((d) => adaptarDia(d, catalogo, equip, nivel));
  return {
    id: idPrograma(nivel, tipo),
    nome: modelo.nome,
    nivel,
    diasPorSemana: metaSemanal,
    dias: ajustarVolume(dias, metaSemanal, nivel, catalogo),
  };
}

/** Recupera um programa pelo id (para o histórico). Ids desconhecidos devolvem undefined. */
export function programaPorId(id: string, modelos: Modelos): Programa | undefined {
  const [nivel, tipo] = id.split('-') as [Nivel, TipoDivisao];
  const modelo = modelos[nivel]?.[tipo];
  if (!modelo) return undefined;
  return {
    id,
    nome: modelo.nome,
    nivel,
    diasPorSemana: modelo.dias.length,
    dias: modelo.dias.map((d) => ({ ...d })),
  };
}

/** Pelo menos um equipamento "de carga" precisa ficar marcado (máquinas, halteres ou barra). */
export function equipamentoValido(equip: EquipamentoDisponivel): boolean {
  return equip.maquinas || equip.halteres || equip.barra;
}

export function todasCombinacoesDeEquipamento(): EquipamentoDisponivel[] {
  const out: EquipamentoDisponivel[] = [];
  for (let m = 0; m < 1 << EQUIPAMENTOS.length; m++) {
    const e = {} as Record<Equipamento, boolean>;
    EQUIPAMENTOS.forEach((k, i) => (e[k] = !!(m & (1 << i))));
    out.push(e);
  }
  return out;
}
