import type { Config, Exercicio, ItemTreino, Nivel, Programa } from '../core/tipos';
import { faixaDoItem, type Faixa } from '../core/faixas';
import { gerarDivisao, programaPorId, type Modelos, type TipoDivisao } from '../core/divisao';
import exerciciosJson from './exercicios.json';
import divisoesJson from './divisoes.json';
import aquecimentoJson from './aquecimento.json';
import guiaJson from './guia.json';

export const exercicios = exerciciosJson as Exercicio[];
export const modelos = divisoesJson as unknown as Modelos;

export interface PassoAquecimento {
  id: string;
  nome: string;
  instrucao: string;
  tempoSeg: number;
}
export const aquecimento = aquecimentoJson as PassoAquecimento[];

const porId = new Map(exercicios.map((e) => [e.id, e]));

export function exercicio(id: string): Exercicio | undefined {
  return porId.get(id);
}

export function passoAquecimento(id: string): PassoAquecimento | undefined {
  return aquecimento.find((a) => a.id === id);
}

/** Divisão do usuário: nível + meta semanal + equipamento disponível. */
export function programaAtual(
  config: Pick<Config, 'nivel' | 'metaSemanal' | 'equipamentos'>,
): Programa {
  return gerarDivisao(config.nivel, config.metaSemanal, modelos, exercicios, config.equipamentos);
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

const NIVEIS: Nivel[] = ['iniciante', 'intermediario', 'avancado'];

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
