/**
 * Voz guiada: O QUE falar e QUANDO, em texto puro. A síntese fica em `src/platform`.
 * Só fala com a voz ligada E o som ligado; a voz vem desligada por padrão.
 */
import type { EstadoPlayer } from './player';
import type { Config, ItemTreino } from './tipos';

export type NomeDe = (exercicioId: string) => string | undefined;

/** "22,5" e não "22.5": o sintetizador pt-BR lê vírgula decimal corretamente. */
function numeroFalado(n: number): string {
  return String(Math.round(n * 100) / 100).replace('.', ',');
}

function repeticoesFaladas(item: ItemTreino): string | null {
  if (item.tempoSeg !== undefined) return `${item.tempoSeg} segundos`;
  if (Array.isArray(item.reps)) return `${item.reps[0]} a ${item.reps[1]} repetições`;
  if (typeof item.reps === 'number') return `${item.reps} repetições`;
  return null;
}

/** "Supino na máquina, série 2 de 3, 25 quilos, 10 a 12 repetições". */
export function falaSerie(
  nome: string,
  serie: number,
  totalSeries: number,
  cargaKg: number | null,
  item: ItemTreino,
): string {
  const partes = [nome, `série ${serie} de ${totalSeries}`];
  if (cargaKg !== null && cargaKg > 0)
    partes.push(`${numeroFalado(cargaKg)} ${cargaKg === 1 ? 'quilo' : 'quilos'}`);
  const r = repeticoesFaladas(item);
  if (r) partes.push(r);
  return partes.join(', ');
}

export const falaProximo = (nome: string) => `Próximo exercício: ${nome}`;
export const FALA_FIM = 'Treino concluído.';
export const FALA_TESTE = 'Voz ligada. Supino na máquina, série 1 de 3, 10 a 12 repetições.';

export function vozAtiva(config: Pick<Config, 'voz' | 'som'>): boolean {
  return config.voz && config.som;
}

/**
 * Falas de uma transição do player (estado anterior → novo).
 * - Entrou num exercício de força (início do treino, fim do descanso ou troca de exercício):
 *   anuncia a série.
 * - Começou o descanso antes de um exercício diferente: "Próximo exercício: …".
 * - Treino terminou: "Treino concluído."
 * Aquecimento: anuncia o nome do passo (só com a voz ligada, como todo o resto).
 * `cargaDe` devolve a carga que vai aparecer pré-preenchida (ou null se ainda não se sabe).
 */
export function falasDaTransicao(
  antes: EstadoPlayer | null,
  depois: EstadoPlayer,
  nomeDe: NomeDe,
  cargaDe: (exercicioId: string) => number | null,
): string[] {
  if (depois.fase === 'fim') {
    return antes && antes.fase !== 'fim' && depois.registradas.length > 0 ? [FALA_FIM] : [];
  }
  const item = depois.itens[depois.exIdx];
  if (!item) return [];
  const nome = nomeDe(item.exercicioId) ?? '';

  if (depois.fase === 'descanso') {
    const entrouNoDescanso = !antes || antes.fase !== 'descanso';
    const mudouExercicio = !!antes && antes.exIdx !== depois.exIdx;
    return entrouNoDescanso && mudouExercicio && !item.aquecimento ? [falaProximo(nome)] : [];
  }

  // fase 'exercicio'
  const mesmaPosicao =
    !!antes &&
    antes.fase === 'exercicio' &&
    antes.exIdx === depois.exIdx &&
    antes.serie === depois.serie &&
    antes.itens[antes.exIdx]?.exercicioId === item.exercicioId;
  if (mesmaPosicao) return [];
  if (item.aquecimento) return [`Aquecimento: ${nome}`];
  return [falaSerie(nome, depois.serie, item.series, cargaDe(item.exercicioId), item)];
}

/**
 * Contagem "3, 2, 1" no fim do descanso. Fala o número quando os segundos restantes acabam de
 * chegar a 3, 2 ou 1. Se o app voltou do segundo plano e pulou números, não fala os atrasados.
 */
export function contagemRegressiva(restanteAntes: number, restanteAgora: number): string | null {
  if (restanteAgora < 1 || restanteAgora > 3) return null;
  if (restanteAntes !== restanteAgora + 1) return null;
  return String(restanteAgora);
}
