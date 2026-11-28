/**
 * Conquistas: todas derivadas do histórico (sessões + séries) e de dois registros de ação
 * (guia lido, exercícios vistos). Nunca são desfeitas.
 *
 * Regra base: nenhuma conquista premia treinar acima da meta semanal nem treinar o mesmo grupo
 * muscular em dias seguidos. Para isso, as regras que contam treinos só contam treinos ELEGÍVEIS:
 * - um treino conta se tiver pelo menos 1 série registrada;
 * - é elegível se estiver entre os `meta` primeiros treinos da sua semana (seg–dom) E não
 *   repetir grupo muscular com um treino anterior do mesmo dia ou do dia anterior.
 * Acrescentar treinos além da meta ou colados no mesmo grupo nunca adianta nem cria conquista.
 */
import { inicioDaSemana, inicioDoDia, DIA_MS } from './datas';
import type {
  Config,
  ConquistaObtida,
  GrupoMuscular,
  IdConquista,
  Sessao,
  SerieRegistrada,
} from './tipos';

export interface DefinicaoConquista {
  id: IdConquista;
  nome: string;
  /** A regra em uma linha (mostrada na comemoração e na tela de conquistas). */
  regra: string;
}

export const CONQUISTAS: readonly DefinicaoConquista[] = [
  { id: 'primeira-faisca', nome: 'Primeira faísca', regra: 'Concluir o primeiro treino.' },
  {
    id: 'semana-perfeita',
    nome: 'Semana perfeita',
    regra: 'Bater a meta da semana sem repetir grupo muscular em dias seguidos.',
  },
  {
    id: 'ritmo-de-forja',
    nome: 'Ritmo de forja',
    regra: 'Ter 4 semanas perfeitas, seguidas ou não.',
  },
  {
    id: 'tecnica-primeiro',
    nome: 'Técnica primeiro',
    regra: 'Fazer o aquecimento completo em 5 treinos.',
  },
  {
    id: 'leitor-atento',
    nome: 'Leitor atento',
    regra: 'Ler a seção "Sinais para parar" do guia de segurança.',
  },
  {
    id: 'carga-honesta',
    nome: 'Carga honesta',
    regra: 'Aceitar uma sugestão de manter ou reduzir a carga.',
  },
  {
    id: 'primeiro-degrau',
    nome: 'Primeiro degrau',
    regra: 'Aceitar a primeira sugestão de subir carga num exercício com 3 treinos ou mais.',
  },
  {
    id: 'explorador',
    nome: 'Explorador',
    regra: 'Abrir o detalhe de 10 exercícios na biblioteca.',
  },
  {
    id: 'volta-por-cima',
    nome: 'Volta por cima',
    regra: 'Voltar a treinar depois de 14 dias ou mais sem treino.',
  },
];

export function conquista(id: IdConquista): DefinicaoConquista {
  return CONQUISTAS.find((c) => c.id === id)!;
}

export interface DadosConquistas {
  sessoes: readonly Sessao[];
  series: readonly SerieRegistrada[];
  grupoDe: (exercicioId: string) => GrupoMuscular | undefined;
  /** Meta para treinos sem `metaSemanal` gravada (anteriores à v0.8.0). */
  metaAtual: number;
  guiaSinaisVistoEm: number | null;
  exerciciosVistos: readonly string[];
  /** Semanas perfeitas já reconhecidas antes (nunca são desfeitas). */
  semanasPerfeitas: readonly number[];
}

interface TreinoAvaliado {
  sessao: Sessao;
  grupos: Set<GrupoMuscular>;
  exercicios: Set<string>;
  semana: number;
  elegivel: boolean;
  /** Posição do treino na semana (1 = primeiro). */
  posicao: number;
}

const DIAS_VOLTA = 14;

function diasEntre(a: number, b: number): number {
  return Math.round((inicioDoDia(b) - inicioDoDia(a)) / DIA_MS);
}

/** Treinos que contam (≥ 1 série), em ordem, com grupos e elegibilidade. */
export function avaliarTreinos(d: DadosConquistas): TreinoAvaliado[] {
  const porSessao = new Map<string, SerieRegistrada[]>();
  for (const s of d.series) {
    const l = porSessao.get(s.sessaoId) ?? [];
    l.push(s);
    porSessao.set(s.sessaoId, l);
  }
  const ordenadas = [...d.sessoes]
    .filter((s) => (porSessao.get(s.id)?.length ?? 0) > 0)
    .sort((a, b) => a.inicio - b.inicio);
  const metaDaSemana = new Map<number, number>();
  const contagem = new Map<number, number>();
  const feitos: TreinoAvaliado[] = [];
  for (const sessao of ordenadas) {
    const series = porSessao.get(sessao.id)!;
    const grupos = new Set(
      series.map((x) => d.grupoDe(x.exercicioId)).filter((g): g is GrupoMuscular => !!g),
    );
    const semana = inicioDaSemana(sessao.inicio);
    if (!metaDaSemana.has(semana)) metaDaSemana.set(semana, sessao.metaSemanal ?? d.metaAtual);
    const posicao = (contagem.get(semana) ?? 0) + 1;
    contagem.set(semana, posicao);
    const colado = feitos.some(
      (t) =>
        diasEntre(t.sessao.inicio, sessao.inicio) <= 1 && [...t.grupos].some((g) => grupos.has(g)),
    );
    feitos.push({
      sessao,
      grupos,
      exercicios: new Set(series.map((x) => x.exercicioId)),
      semana,
      posicao,
      elegivel: posicao <= metaDaSemana.get(semana)! && !colado,
    });
  }
  return feitos;
}

/**
 * Semanas perfeitas: no momento em que o treino nº `meta` da semana termina, todos os treinos da
 * semana até ele são elegíveis (nenhum repetiu grupo em dias seguidos). É a mesma decisão tomada
 * ao vivo, então o resultado não depende de quando a avaliação roda; treinos depois disso não
 * desfazem nada. Devolve semana → data em que ficou perfeita.
 */
export function semanasPerfeitasDe(d: DadosConquistas): Map<number, number> {
  const treinos = avaliarTreinos(d);
  const res = new Map<number, number>();
  const porSemana = new Map<number, TreinoAvaliado[]>();
  for (const t of treinos) porSemana.set(t.semana, [...(porSemana.get(t.semana) ?? []), t]);
  for (const [semana, lista] of porSemana) {
    const meta = lista[0]!.sessao.metaSemanal ?? d.metaAtual;
    if (lista.length < meta) continue;
    const ateMeta = lista.slice(0, meta);
    if (ateMeta.every((t) => t.elegivel)) res.set(semana, ateMeta[meta - 1]!.sessao.fim);
  }
  return res;
}

/** Data em que cada conquista foi cumprida, só pelo histórico (sem olhar o que já foi dado). */
export function avaliarConquistas(
  d: DadosConquistas,
  agora: number,
): { obtidas: Partial<Record<IdConquista, number>>; semanasPerfeitas: number[] } {
  const ob: Partial<Record<IdConquista, number>> = {};
  const elegiveis = avaliarTreinos(d).filter((t) => t.elegivel);
  const todos = avaliarTreinos(d);

  if (elegiveis[0]) ob['primeira-faisca'] = elegiveis[0].sessao.fim;

  const calculadas = semanasPerfeitasDe(d);
  const semanas = new Map<number, number>(calculadas);
  for (const s of d.semanasPerfeitas) if (!semanas.has(s)) semanas.set(s, agora);
  const datas = [...semanas.values()].sort((a, b) => a - b);
  if (datas[0] !== undefined) ob['semana-perfeita'] = datas[0];
  if (datas[3] !== undefined) ob['ritmo-de-forja'] = datas[3];

  const comAquecimento = elegiveis.filter((t) => t.sessao.aquecimento === 'completo');
  if (comAquecimento[4]) ob['tecnica-primeiro'] = comAquecimento[4].sessao.fim;

  if (d.guiaSinaisVistoEm !== null) ob['leitor-atento'] = d.guiaSinaisVistoEm;

  const honesta = elegiveis.find((t) =>
    t.sessao.decisoesCarga?.some((x) => x.aceita && (x.tipo === 'manter' || x.tipo === 'reduzir')),
  );
  if (honesta) ob['carga-honesta'] = honesta.sessao.fim;

  for (let i = 0; i < elegiveis.length && !ob['primeiro-degrau']; i++) {
    const t = elegiveis[i]!;
    for (const x of t.sessao.decisoesCarga ?? []) {
      if (!x.aceita || x.tipo !== 'subir') continue;
      const treinosDoEx = elegiveis.slice(0, i + 1).filter((u) => u.exercicios.has(x.exercicioId));
      if (treinosDoEx.length >= 3) {
        ob['primeiro-degrau'] = t.sessao.fim;
        break;
      }
    }
  }

  if (new Set(d.exerciciosVistos).size >= 10) ob['explorador'] = agora;

  for (let i = 1; i < todos.length; i++) {
    const t = todos[i]!;
    const ant = todos[i - 1]!;
    if (t.elegivel && t.sessao.inicio - ant.sessao.fim >= DIAS_VOLTA * DIA_MS) {
      ob['volta-por-cima'] = t.sessao.fim;
      break;
    }
  }

  return { obtidas: ob, semanasPerfeitas: [...semanas.keys()].sort((a, b) => a - b) };
}

type CamposConquistas = Pick<
  Config,
  'conquistas' | 'semanasPerfeitas' | 'conquistasIniciadas' | 'avisoRetroativo' | 'comemorar'
>;

/**
 * Atualiza as conquistas da config a partir do histórico.
 * - Primeira avaliação (`conquistasIniciadas` false: 1ª abertura da v0.8.0 ou backup antigo):
 *   tudo o que o histórico já cumpre é marcado como retroativo, SEM comemoração, e fica um único
 *   aviso com a quantidade.
 * - Depois: cada conquista nova entra na fila `comemorar` uma única vez.
 * Nada já obtido é removido.
 */
export function atualizarConquistas(
  atual: CamposConquistas,
  d: DadosConquistas,
  agora: number,
): { campos: CamposConquistas; novas: IdConquista[] } {
  const { obtidas, semanasPerfeitas } = avaliarConquistas(
    { ...d, semanasPerfeitas: [...new Set([...d.semanasPerfeitas, ...atual.semanasPerfeitas])] },
    agora,
  );
  const conquistas = { ...atual.conquistas };
  const novas: IdConquista[] = [];
  const retroativa = !atual.conquistasIniciadas;
  for (const c of CONQUISTAS) {
    const em = obtidas[c.id];
    if (em === undefined || conquistas[c.id]) continue;
    conquistas[c.id] = { em, retroativa } satisfies ConquistaObtida;
    novas.push(c.id);
  }
  return {
    campos: {
      conquistas,
      semanasPerfeitas,
      conquistasIniciadas: true,
      avisoRetroativo: retroativa
        ? novas.length > 0
          ? novas.length
          : null
        : atual.avisoRetroativo,
      comemorar: retroativa ? atual.comemorar : [...atual.comemorar, ...novas],
    },
    novas: retroativa ? [] : novas,
  };
}
