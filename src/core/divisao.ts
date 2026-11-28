/**
 * Divisão de treino gerada a partir do nível, da meta semanal e do equipamento disponível.
 * Rotação A/B/C...: o próximo treino é sempre o seguinte da sequência (ver `indiceTreinoDoDia`),
 * independente do dia da semana.
 */
import type {
  DiaPrograma,
  Equipamento,
  EquipamentoDisponivel,
  Exercicio,
  ItemTreino,
  Nivel,
  Programa,
} from './tipos';
import { EQUIPAMENTOS } from './tipos';

/** ab = corpo inteiro A/B; abc = empurrar/puxar/pernas; ul = superior/inferior ×2. */
export type TipoDivisao = 'ab' | 'abc' | 'ul';

export interface ModeloDivisao {
  nome: string;
  descricao: string;
  dias: DiaPrograma[];
}

/** Modelos por nível e tipo (src/data/divisoes.json). */
export type Modelos = Record<Nivel, Record<TipoDivisao, ModeloDivisao>>;

/** Meta 2 → corpo inteiro A/B; 3, 5 e 6 → ABC; 4 → superior/inferior. */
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

/** Programa da rotina do usuário (ids estáveis: `iniciante-abc` continua o mesmo de antes). */
export function gerarDivisao(
  nivel: Nivel,
  metaSemanal: number,
  modelos: Modelos,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel = TODO_EQUIPAMENTO,
): Programa {
  const tipo = tipoDivisao(metaSemanal);
  const modelo = modelos[nivel][tipo];
  return {
    id: idPrograma(nivel, tipo),
    nome: modelo.nome,
    nivel,
    diasPorSemana: metaSemanal,
    dias: modelo.dias.map((d) => adaptarDia(d, catalogo, equip, nivel)),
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
