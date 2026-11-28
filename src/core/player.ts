/**
 * Máquina de estados do player de treino. Pura: recebe `agora` (timestamp ms) nos eventos,
 * nunca lê o relógio sozinha. O descanso é guardado como timestamp de término, então o
 * tempo restante continua certo mesmo com a aba minimizada ou o app fechado.
 */
import type { DecisaoCarga, ItemTreino, Sessao, SerieRegistrada } from './tipos';
import { VERSAO_SCHEMA } from './tipos';
import { faixaDoItem } from './faixas';

export type FasePlayer = 'exercicio' | 'descanso' | 'fim';

export interface EstadoPlayer {
  versao: number;
  sessaoId: string;
  programaId: string;
  dia: number;
  inicio: number;
  itens: ItemTreino[];
  /** Exercício/série que o usuário vai executar a seguir. */
  exIdx: number;
  serie: number;
  fase: FasePlayer;
  descansoFim: number | null;
  descansoTotalSeg: number;
  ajusteDescanso: number;
  registradas: SerieRegistrada[];
  fim: number | null;
  /** Fim do cronômetro de um item por tempo (aquecimento), por timestamp. */
  cronometroFim?: number | null;
  /** Algum passo do aquecimento foi pulado. */
  aquecimentoPulado?: boolean;
  /** Decisões sobre sugestões de carga (uma por exercício; a última vale). */
  decisoes?: DecisaoCarga[];
}

export type EventoPlayer =
  | { tipo: 'CONCLUIR_SERIE'; reps: number; cargaKg: number; agora: number }
  | { tipo: 'ADICIONAR_TEMPO'; seg: number }
  | { tipo: 'PULAR_DESCANSO' }
  | { tipo: 'TICK'; agora: number }
  | { tipo: 'PULAR_EXERCICIO'; agora: number }
  | { tipo: 'TROCAR_EXERCICIO'; exercicioId: string }
  | { tipo: 'INICIAR_CRONOMETRO'; agora: number }
  | { tipo: 'DECIDIR_SUGESTAO'; decisao: DecisaoCarga }
  | { tipo: 'FINALIZAR'; agora: number };

export interface ParamsInicio {
  sessaoId: string;
  programaId: string;
  dia: number;
  itens: ItemTreino[];
  agora: number;
  ajusteDescanso?: number;
}

export function iniciarPlayer(p: ParamsInicio): EstadoPlayer {
  return {
    versao: VERSAO_SCHEMA,
    sessaoId: p.sessaoId,
    programaId: p.programaId,
    dia: p.dia,
    inicio: p.agora,
    itens: p.itens,
    exIdx: 0,
    serie: 1,
    fase: p.itens.length === 0 ? 'fim' : 'exercicio',
    descansoFim: null,
    descansoTotalSeg: 0,
    ajusteDescanso: p.ajusteDescanso ?? 0,
    registradas: [],
    fim: p.itens.length === 0 ? p.agora : null,
  };
}

export function itemAtual(e: EstadoPlayer): ItemTreino | undefined {
  return e.itens[e.exIdx];
}

/** Segundos restantes do cronômetro de um item por tempo (aquecimento). */
export function segundosCronometro(e: EstadoPlayer, agora: number): number {
  const item = e.itens[e.exIdx];
  if (!item?.tempoSeg) return 0;
  if (!e.cronometroFim) return item.tempoSeg;
  return Math.max(0, Math.ceil((e.cronometroFim - agora) / 1000));
}

export function segundosRestantes(e: EstadoPlayer, agora: number): number {
  if (e.fase !== 'descanso' || e.descansoFim === null) return 0;
  return Math.max(0, Math.ceil((e.descansoFim - agora) / 1000));
}

function finalizar(e: EstadoPlayer, agora: number): EstadoPlayer {
  return { ...e, fase: 'fim', descansoFim: null, fim: agora };
}

function proximaPosicao(e: EstadoPlayer): { exIdx: number; serie: number } | null {
  const item = e.itens[e.exIdx];
  if (!item) return null;
  if (e.serie < item.series) return { exIdx: e.exIdx, serie: e.serie + 1 };
  if (e.exIdx + 1 < e.itens.length) return { exIdx: e.exIdx + 1, serie: 1 };
  return null;
}

/** Avança para o próximo item sem registrar série nem descanso (aquecimento concluído). */
function avancarSemRegistro(e: EstadoPlayer, agora: number): EstadoPlayer {
  if (e.exIdx + 1 >= e.itens.length) return finalizar(e, agora);
  return {
    ...e,
    exIdx: e.exIdx + 1,
    serie: 1,
    fase: 'exercicio',
    descansoFim: null,
    cronometroFim: null,
  };
}

export function reduzirPlayer(e: EstadoPlayer, ev: EventoPlayer): EstadoPlayer {
  if (e.fase === 'fim') return e;
  switch (ev.tipo) {
    case 'CONCLUIR_SERIE': {
      if (e.fase !== 'exercicio') return e;
      const item = e.itens[e.exIdx];
      if (!item) return finalizar(e, ev.agora);
      if (item.aquecimento) return avancarSemRegistro(e, ev.agora);
      const registro: SerieRegistrada = {
        sessaoId: e.sessaoId,
        exercicioId: item.exercicioId,
        numero: e.serie,
        reps: Math.max(0, Math.round(ev.reps)),
        cargaKg: Math.max(0, ev.cargaKg),
      };
      const faixa = faixaDoItem(item);
      if (faixa) {
        registro.repsMin = faixa[0];
        registro.repsMax = faixa[1];
      }
      const comRegistro = { ...e, registradas: [...e.registradas, registro] };
      const prox = proximaPosicao(e);
      if (!prox) return finalizar(comRegistro, ev.agora);
      const descanso = Math.max(0, item.descansoSeg + e.ajusteDescanso);
      if (descanso === 0) return { ...comRegistro, ...prox };
      return {
        ...comRegistro,
        ...prox,
        fase: 'descanso',
        descansoFim: ev.agora + descanso * 1000,
        descansoTotalSeg: descanso,
      };
    }
    case 'ADICIONAR_TEMPO': {
      if (e.fase !== 'descanso' || e.descansoFim === null) return e;
      return {
        ...e,
        descansoFim: e.descansoFim + ev.seg * 1000,
        descansoTotalSeg: e.descansoTotalSeg + ev.seg,
      };
    }
    case 'PULAR_DESCANSO':
      if (e.fase !== 'descanso') return e;
      return { ...e, fase: 'exercicio', descansoFim: null };
    case 'TICK':
      if (e.fase === 'descanso' && e.descansoFim !== null && ev.agora >= e.descansoFim) {
        return { ...e, fase: 'exercicio', descansoFim: null };
      }
      if (e.fase === 'exercicio' && e.cronometroFim && ev.agora >= e.cronometroFim) {
        return avancarSemRegistro(e, ev.agora);
      }
      return e;
    case 'INICIAR_CRONOMETRO': {
      const item = e.itens[e.exIdx];
      if (e.fase !== 'exercicio' || !item?.tempoSeg || e.cronometroFim) return e;
      return { ...e, cronometroFim: ev.agora + item.tempoSeg * 1000 };
    }
    case 'TROCAR_EXERCICIO': {
      const item = e.itens[e.exIdx];
      if (
        e.fase !== 'exercicio' ||
        !item ||
        item.aquecimento ||
        item.exercicioId === ev.exercicioId
      )
        return e;
      const itens = e.itens.map((it, i) =>
        i === e.exIdx ? { ...it, exercicioId: ev.exercicioId } : it,
      );
      return { ...e, itens };
    }
    case 'PULAR_EXERCICIO': {
      const pulado = e.itens[e.exIdx]?.aquecimento ? { aquecimentoPulado: true } : {};
      return avancarSemRegistro({ ...e, ...pulado }, ev.agora);
    }
    case 'DECIDIR_SUGESTAO': {
      const outras = (e.decisoes ?? []).filter((d) => d.exercicioId !== ev.decisao.exercicioId);
      return { ...e, decisoes: [...outras, ev.decisao] };
    }
    case 'FINALIZAR':
      return finalizar(e, ev.agora);
  }
}

/** Séries de força do treino (o aquecimento não conta). */
export function totalSeries(e: EstadoPlayer): number {
  return e.itens.reduce((a, i) => a + (i.aquecimento ? 0 : i.series), 0);
}

export function duracaoSeg(e: EstadoPlayer): number {
  const fim = e.fim ?? e.inicio;
  return Math.max(0, Math.round((fim - e.inicio) / 1000));
}

/** Sessão a salvar no fim do treino (com o que as conquistas precisam). */
export function sessaoDoPlayer(e: EstadoPlayer, metaSemanal: number): Sessao {
  const fim = e.fim ?? e.inicio;
  const temAquecimento = e.itens.some((i) => i.aquecimento);
  const sessao: Sessao = {
    id: e.sessaoId,
    programaId: e.programaId,
    dia: e.dia,
    inicio: e.inicio,
    fim,
    duracaoSeg: Math.max(0, Math.round((fim - e.inicio) / 1000)),
    metaSemanal,
  };
  if (temAquecimento) sessao.aquecimento = e.aquecimentoPulado ? 'pulado' : 'completo';
  if (e.decisoes?.length) sessao.decisoesCarga = e.decisoes;
  return sessao;
}
