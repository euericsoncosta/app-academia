import type {
  Config,
  DiaPrograma,
  Exercicio,
  GrupoMuscular,
  ItemTreino,
  Nivel,
  Programa,
} from '../core/tipos';
import { faixaDoItem, type Faixa } from '../core/faixas';
import {
  divisaoEfetiva,
  frequenciaSemanal,
  gerarDivisao,
  programaPorId,
  type ModeloDivisao,
  type Modelos,
  type TipoDivisao,
} from '../core/divisao';
import exerciciosJson from './exercicios.json';
import divisoesJson from './divisoes.json';
import catalogoJson from './divisoes-catalogo.json';
import aquecimentoJson from './aquecimento.json';
import guiaJson from './guia.json';

export const exercicios = exerciciosJson as Exercicio[];
const porId = new Map(exercicios.map((e) => [e.id, e]));
const grupoDe = (id: string) => porId.get(id)?.grupo;

type Base = 'ab' | 'abc' | 'ul';
const base = divisoesJson as unknown as Record<Nivel, Record<Base, ModeloDivisao>>;

interface Parte {
  de: Base;
  dia: number;
  grupos?: GrupoMuscular[];
  semGrupos?: GrupoMuscular[];
}
interface DiaComposto {
  titulo: string;
  foco?: string;
  chamada?: string;
  corpoInteiro?: boolean;
  variar?: number;
  partes: Parte[];
}
interface TextoDivisao {
  nome: string;
  nomePorMeta?: Record<string, string>;
  paraQuem: string;
  paraQuemPorMeta?: Record<string, string>;
}
const catalogo = catalogoJson as unknown as {
  textos: Record<TipoDivisao, TextoDivisao>;
  compostas: Record<Exclude<TipoDivisao, Base>, DiaComposto[]>;
};

const NOME_NIVEL: Record<Nivel, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

/** Divisões novas (v0.9.0) montadas com os treinos já existentes do nível: mesmos exercícios e faixas. */
function compor(nivel: Nivel, tipo: Exclude<TipoDivisao, Base>): ModeloDivisao {
  const dias: DiaPrograma[] = catalogo.compostas[tipo].map((c) => {
    const fonte = base[nivel][c.partes[0]!.de].dias[c.partes[0]!.dia]!;
    const itens: ItemTreino[] = c.partes.flatMap((p) =>
      base[nivel][p.de].dias[p.dia]!.itens.filter((i) => {
        const g = grupoDe(i.exercicioId);
        if (!g) return false;
        if (p.grupos && !p.grupos.includes(g)) return false;
        return !p.semGrupos?.includes(g);
      }),
    );
    return {
      titulo: c.titulo,
      foco: c.foco ?? fonte.foco,
      chamada: c.chamada ?? fonte.chamada,
      ...(c.corpoInteiro ? { corpoInteiro: true } : {}),
      ...(c.variar ? { variar: c.variar } : {}),
      itens: itens.map((i) => ({ ...i })),
    };
  });
  return {
    nome: `${NOME_NIVEL[nivel]}: ${catalogo.textos[tipo].nome.toLowerCase()}`,
    descricao: catalogo.textos[tipo].paraQuem,
    dias,
  };
}

const NIVEIS: Nivel[] = ['iniciante', 'intermediario', 'avancado'];
/** Todas as divisões de todos os níveis. As de corpo inteiro marcam os dias como `corpoInteiro`. */
export const modelos: Modelos = Object.fromEntries(
  NIVEIS.map((n) => [
    n,
    {
      ab: { ...base[n].ab, dias: base[n].ab.dias.map((d) => ({ ...d, corpoInteiro: true })) },
      abc: base[n].abc,
      ul: base[n].ul,
      ulf: compor(n, 'ulf'),
      abcd: compor(n, 'abcd'),
      ulppl: compor(n, 'ulppl'),
      ppl2: compor(n, 'ppl2'),
    },
  ]),
) as Modelos;

/** Nome da divisão para a meta (ex.: corpo inteiro na meta 3 é "A/B/A (alternando)"). */
export function nomeDivisao(tipo: TipoDivisao, meta: number): string {
  const t = catalogo.textos[tipo];
  return t.nomePorMeta?.[String(meta)] ?? t.nome;
}

/** Uma linha: para quem serve + quantas vezes por semana cada grupo principal é treinado. */
export function explicacaoDivisao(tipo: TipoDivisao, meta: number, nivel: Nivel): string {
  const t = catalogo.textos[tipo];
  const [min, max] = frequenciaSemanal(modelos[nivel][tipo].dias, meta, grupoDe);
  const fmt = (x: number) => String(Math.round(x * 10) / 10).replace('.', ',');
  const freq = Math.abs(max - min) < 0.05 ? `${fmt(min)}×` : `${fmt(min)} a ${fmt(max)}×`;
  return `${t.paraQuemPorMeta?.[String(meta)] ?? t.paraQuem} Grupos principais: ${freq} por semana.`;
}
export interface PassoAquecimento {
  id: string;
  nome: string;
  instrucao: string;
  tempoSeg: number;
}
export const aquecimento = aquecimentoJson as PassoAquecimento[];

export function exercicio(id: string): Exercicio | undefined {
  return porId.get(id);
}

export function passoAquecimento(id: string): PassoAquecimento | undefined {
  return aquecimento.find((a) => a.id === id);
}

/** Divisão do usuário: nível + meta + divisão escolhida + variação + equipamento disponível. */
export function programaAtual(
  config: Pick<Config, 'nivel' | 'metaSemanal' | 'equipamentos'> &
    Partial<Pick<Config, 'divisao' | 'variacao'>>,
): Programa {
  return gerarDivisao(config.nivel, config.metaSemanal, modelos, exercicios, config.equipamentos, {
    tipo: divisaoEfetiva({ divisao: config.divisao ?? null, metaSemanal: config.metaSemanal }),
    variacao: config.variacao ?? 0,
  });
}

/** Programa (títulos dos dias) de uma sessão do histórico. */
export function programaDaSessao(programaId: string): Programa | undefined {
  return programaPorId(programaId, modelos);
}

/**
 * Faixa de repetições VIGENTE de um exercício: da divisão atual do usuário; se não estiver nela,
 * do primeiro modelo que o usa; senão null. Usada só para gravar séries novas e na migração das
 * antigas; gráficos e progressão leem a faixa gravada em cada série.
 */
export function faixaVigenteDe(
  exercicioId: string,
  config: Pick<Config, 'nivel' | 'metaSemanal' | 'equipamentos'>,
): Faixa | null {
  for (const d of programaAtual(config).dias)
    for (const i of d.itens) if (i.exercicioId === exercicioId) return faixaDoItem(i);
  for (const nivel of Object.values(modelos))
    for (const m of Object.values(nivel))
      for (const d of m.dias)
        for (const i of d.itens) if (i.exercicioId === exercicioId) return faixaDoItem(i);
  return null;
}

/** Mínimo da faixa vigente (para séries sem faixa gravada); 1 se o exercício não tem faixa. */
export function minimoRepsDe(
  exercicioId: string,
  config: Pick<Config, 'nivel' | 'metaSemanal' | 'equipamentos'>,
): number {
  return faixaVigenteDe(exercicioId, config)?.[0] ?? 1;
}

/** Itens de aquecimento cronometrados, antes do primeiro exercício de força. */
export function itensAquecimento(): ItemTreino[] {
  return aquecimento.map((a) => ({
    exercicioId: a.id,
    series: 1,
    tempoSeg: a.tempoSeg,
    descansoSeg: 0,
    aquecimento: true,
  }));
}

export interface FaixaDoNivel {
  nivel: Nivel;
  faixa: Faixa | null;
  /** 'exercicio': o exercício está nas divisões do nível; 'grupo': faixa usual do grupo no nível. */
  origem: 'exercicio' | 'grupo' | null;
}

/**
 * Faixa de repetições sugerida para o exercício em cada nível, tirada das próprias divisões do
 * app (a do tipo de divisão do usuário primeiro). Se o exercício não aparece no nível, usa a
 * faixa mais comum do mesmo grupo muscular nesse nível.
 */
export function faixasPorNivel(exercicioId: string, tipoPreferido: TipoDivisao): FaixaDoNivel[] {
  const ex = exercicio(exercicioId);
  return NIVEIS.map((nivel) => {
    const tipos = [
      tipoPreferido,
      ...(['ab', 'abc', 'ul'] as TipoDivisao[]).filter((t) => t !== tipoPreferido),
    ];
    const itens = tipos.flatMap((t) => modelos[nivel][t].dias.flatMap((d) => d.itens));
    const doEx = itens.find((i) => i.exercicioId === exercicioId && faixaDoItem(i));
    if (doEx) return { nivel, faixa: faixaDoItem(doEx), origem: 'exercicio' as const };
    const contagem = new Map<string, number>();
    for (const i of itens) {
      const f = faixaDoItem(i);
      if (!f || exercicio(i.exercicioId)?.grupo !== ex?.grupo) continue;
      const k = f.join('-');
      contagem.set(k, (contagem.get(k) ?? 0) + 1);
    }
    const melhor = [...contagem.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0];
    if (!melhor) return { nivel, faixa: null, origem: null };
    const [a, b] = melhor[0].split('-').map(Number) as [number, number];
    return { nivel, faixa: [a, b] as Faixa, origem: 'grupo' as const };
  });
}

export interface SecaoGuia {
  id: string;
  titulo: string;
  paragrafos: string[];
  lista?: string[];
  destaque?: string;
}
export const guia = guiaJson as { aviso: string; secoes: SecaoGuia[] };
