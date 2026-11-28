/**
 * Biblioteca de exercícios: busca (sem acento e sem diferenciar maiúsculas), filtros por
 * equipamento e nível, "só o que tenho" e agrupamento por grupo muscular.
 */
import { disponivel } from './divisao';
import type { Equipamento, EquipamentoDisponivel, Exercicio, GrupoMuscular, Nivel } from './tipos';

/** Filtro de equipamento da biblioteca: as categorias do Perfil + peso corporal. */
export type FiltroEquipamento = Equipamento | 'corporal';

export interface FiltroBiblioteca {
  busca: string;
  /** Vazio = todos. Com itens: o exercício serve se usar QUALQUER um deles. */
  equipamentos: readonly FiltroEquipamento[];
  /** Vazio = todos. */
  niveis: readonly Nivel[];
  /** Só exercícios possíveis com o equipamento marcado no Perfil. */
  soOQueTenho: boolean;
}

export const FILTRO_INICIAL: FiltroBiblioteca = {
  busca: '',
  equipamentos: [],
  niveis: [],
  soOQueTenho: true,
};

export const ORDEM_GRUPOS: readonly GrupoMuscular[] = [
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

/** Minúsculas, sem acentos e sem espaços repetidos: "Elevação  Pélvica" → "elevacao pelvica". */
export function normalizarBusca(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Todas as palavras da busca precisam aparecer no nome (em qualquer ordem). */
export function casaBusca(nome: string, busca: string): boolean {
  const termos = normalizarBusca(busca).split(' ').filter(Boolean);
  if (termos.length === 0) return true;
  const alvo = normalizarBusca(nome);
  return termos.every((t) => alvo.includes(t));
}

function casaEquipamento(ex: Exercicio, filtros: readonly FiltroEquipamento[]): boolean {
  if (filtros.length === 0) return true;
  return filtros.some((f) => (f === 'corporal' ? ex.requer.length === 0 : ex.requer.includes(f)));
}

export function filtrarExercicios(
  catalogo: readonly Exercicio[],
  filtro: FiltroBiblioteca,
  equipDoUsuario: EquipamentoDisponivel,
): Exercicio[] {
  return catalogo.filter(
    (ex) =>
      casaBusca(ex.nome, filtro.busca) &&
      casaEquipamento(ex, filtro.equipamentos) &&
      (filtro.niveis.length === 0 || filtro.niveis.includes(ex.nivel)) &&
      (!filtro.soOQueTenho || disponivel(ex, equipDoUsuario)),
  );
}

export interface GrupoDaBiblioteca {
  grupo: GrupoMuscular;
  exercicios: Exercicio[];
}

/** Agrupa na ordem fixa dos grupos, em ordem alfabética dentro de cada um; grupos vazios saem. */
export function agruparPorGrupo(lista: readonly Exercicio[]): GrupoDaBiblioteca[] {
  return ORDEM_GRUPOS.map((grupo) => ({
    grupo,
    exercicios: lista
      .filter((e) => e.grupo === grupo)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
  })).filter((g) => g.exercicios.length > 0);
}

/** Liga/desliga um item numa lista de filtros (sem mutar). */
export function alternarFiltro<T>(lista: readonly T[], item: T): T[] {
  return lista.includes(item) ? lista.filter((x) => x !== item) : [...lista, item];
}
