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
    // Troca que muda o papel (multiarticular ↔ isolado): o substituto usa os parâmetros dele para
    // o nível (ex.: stiff → cadeira flexora não herda 8-12 com 120s de descanso).
    const mudouPapel = escolhido.id !== ex.id && ehPrincipal(escolhido) !== ehPrincipal(ex);
    itens.push({
      ...item,
      ...(mudouPapel ? parametrosAdicionado(escolhido, nivel) : {}),
      exercicioId: escolhido.id,
    });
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

/**
 * Recomendada que muda com o nível (v0.10.1). Meta 3: o iniciante fica no corpo inteiro A/B/A
 * (frequência alta, pouco volume por sessão, aprende os movimentos); intermediário e avançado vão
 * para superior/inferior/corpo inteiro: os principais seguem 2× por semana, mas com sessões mais
 * focadas — no corpo inteiro, o piso maior desses níveis vira sessões longas de corpo todo.
 */
export const RECOMENDADA_POR_NIVEL: Readonly<Record<number, Partial<Record<Nivel, TipoDivisao>>>> =
  {
    3: { intermediario: 'ulf', avancado: 'ulf' },
  };

/** Divisões da meta, com a recomendada para o nível primeiro. */
export function divisoesDaMeta(meta: number, nivel: Nivel = 'iniciante'): readonly TipoDivisao[] {
  const m = Math.min(6, Math.max(2, meta));
  const base = DIVISOES_POR_META[m]!;
  const rec = RECOMENDADA_POR_NIVEL[m]?.[nivel] ?? base[0]!;
  return [rec, ...base.filter((t) => t !== rec)];
}

export function divisaoRecomendada(meta: number, nivel: Nivel = 'iniciante'): TipoDivisao {
  return divisoesDaMeta(meta, nivel)[0]!;
}

/** Divisão em uso: a escolhida, se existir para a meta; senão a recomendada para o nível. */
export function divisaoEfetiva(config: {
  divisao: TipoDivisao | null;
  metaSemanal: number;
  nivel?: Nivel;
}) {
  const opcoes = divisoesDaMeta(config.metaSemanal, config.nivel);
  return config.divisao && opcoes.includes(config.divisao)
    ? config.divisao
    : divisaoRecomendada(config.metaSemanal, config.nivel);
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
 * Faixas de séries SEMANAIS por grupo (contando o grupo principal de cada exercício), com meta ≥ 3.
 * Piso dos grupos principais por nível (6 / 8 / 10): volume suficiente para hipertrofia; teto
 * (10 / 14 / 18) conservador, menor no iniciante. Os grupos menores têm piso 0 porque recebem
 * trabalho indireto dos multiarticulares. Com meta 2, o piso dos principais é 3 (ver PISO_META_2).
 */
export const FAIXAS_VOLUME: Readonly<
  Record<Nivel, { principal: [number, number]; secundario: [number, number] }>
> = {
  iniciante: { principal: [6, 10], secundario: [0, 6] },
  intermediario: { principal: [8, 14], secundario: [0, 9] },
  avancado: { principal: [10, 18], secundario: [0, 12] },
};

/** Meta 2 (dois treinos de corpo inteiro): piso de 3 séries por grupo principal, em todos os níveis. */
export const PISO_META_2 = 3;

export function faixaVolume(nivel: Nivel, grupo: GrupoMuscular, meta = 3): [number, number] {
  const f = FAIXAS_VOLUME[nivel];
  if (!GRUPOS_PRINCIPAIS.includes(grupo)) return f.secundario;
  return meta <= 2 ? [PISO_META_2, f.principal[1]] : f.principal;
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
/** Exercício ADICIONADO pelo ajuste começa com pelo menos 3 séries. */
export const MIN_SERIES_ADICIONADO = 3;

const seriesDoDia = (d: DiaPrograma) =>
  d.itens.reduce((a, i) => a + (i.aquecimento ? 0 : i.series), 0);

/**
 * Parâmetros próprios de um exercício adicionado pelo ajuste, pelo papel e pelo nível:
 * isolados com faixa alta e descanso curto; multiarticulares com faixa média e descanso maior.
 */
export const PARAMETROS_ADICIONADO: Readonly<
  Record<
    Nivel,
    Record<'isolado' | 'multiarticular', { reps: [number, number]; descansoSeg: number }>
  >
> = {
  iniciante: {
    isolado: { reps: [12, 15], descansoSeg: 60 },
    multiarticular: { reps: [10, 12], descansoSeg: 90 },
  },
  intermediario: {
    isolado: { reps: [10, 15], descansoSeg: 60 },
    multiarticular: { reps: [8, 12], descansoSeg: 90 },
  },
  avancado: {
    isolado: { reps: [10, 15], descansoSeg: 75 },
    multiarticular: { reps: [8, 12], descansoSeg: 120 },
  },
};

export function parametrosAdicionado(
  ex: Pick<Exercicio, 'padrao'>,
  nivel: Nivel,
): { reps: [number, number]; descansoSeg: number } {
  const p = PARAMETROS_ADICIONADO[nivel][ehPrincipal(ex) ? 'multiarticular' : 'isolado'];
  return { reps: [p.reps[0], p.reps[1]], descansoSeg: p.descansoSeg };
}
/**
 * Teto de séries de um exercício quando o ajuste precisa SUBIR volume: 4, e 5 no avançado (o
 * posterior do avançado, treinado 1× por semana no ABC/ABCD, só tem 2 padrões de movimento).
 */
export const MAX_SERIES_POR_NIVEL: Readonly<Record<Nivel, number>> = {
  iniciante: 4,
  intermediario: 4,
  avancado: 5,
};

/**
 * Põe cada grupo dentro da faixa do nível e da meta.
 * - Acima do teto: tira 1 série dos acessórios, depois dos principais (nunca abaixo de 2), então
 *   remove acessórios e, por último, um principal repetido do mesmo grupo no mesmo dia. Todo dia
 *   mantém ao menos 1 principal de cada grupo seu. Mais treinos não significam mais volume.
 * - Grupo principal abaixo do piso: sobe séries (até 4 por exercício, o de menos séries primeiro)
 *   e, se não bastar, adiciona um acessório do grupo num dia que JÁ treina esse grupo (não cria
 *   grupo novo em treinos seguidos), sempre sem passar do teto e só com equipamento disponível e
 *   nível até o do usuário.
 */
export function ajustarVolume(
  dias: readonly DiaPrograma[],
  meta: number,
  nivel: Nivel,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel = TODO_EQUIPAMENTO,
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
  // Sentido inverso: grupos principais abaixo do piso.
  if (res.length === 0) return res;
  const porSessao = meta / res.length; // séries/semana que 1 série a mais num dia representa
  for (const g of GRUPOS_PRINCIPAIS) {
    const [piso, teto] = faixaVolume(nivel, g, meta);
    const vol = () => volumeSemanal(res, meta, grupoDe)[g];
    for (let guarda = 0; guarda < 100 && vol() < piso; guarda++) {
      const itens = res.flatMap((d) =>
        d.itens
          .filter((i) => !i.aquecimento && grupoDe(i.exercicioId) === g)
          .map((i) => ({ d, i, principal: ehPrincipal(porId.get(i.exercicioId)!) })),
      );
      if (vol() + porSessao > teto + 1e-9) break;
      // 1) sobe séries: o de menos séries primeiro; empate, o principal primeiro
      const sobe = itens
        .filter((x) => x.i.series < MAX_SERIES_POR_NIVEL[nivel])
        .sort((a, b) => a.i.series - b.i.series || Number(b.principal) - Number(a.principal))[0];
      if (sobe) {
        sobe.i.series++;
        continue;
      }
      // 2) adiciona um exercício do grupo num dia que já treina o grupo, ou num dia de corpo
      //    inteiro (exceção à regra de dias seguidos), o de menos séries primeiro. Só padrões de
      //    movimento que o dia ainda NÃO tem, com os parâmetros do exercício para o nível (nunca
      //    os do item que ele complementa) e pelo menos 3 séries.
      const usadosNoPrograma = new Set(res.flatMap((d) => d.itens.map((i) => i.exercicioId)));
      const dias = res
        .filter((d) => d.corpoInteiro || d.itens.some((i) => grupoDe(i.exercicioId) === g))
        .sort((a, b) => seriesDoDia(a) - seriesDoDia(b));
      let adicionou = false;
      for (const dia of dias) {
        const padroesDoDia = new Set(dia.itens.map((i) => porId.get(i.exercicioId)?.padrao));
        const novo = catalogo
          .filter(
            (e) =>
              e.grupo === g &&
              disponivel(e, equip) &&
              ORDEM_NIVEL[e.nivel] <= ORDEM_NIVEL[nivel] &&
              !padroesDoDia.has(e.padrao),
          )
          .sort(
            (a, b) =>
              Number(ehPrincipal(a)) - Number(ehPrincipal(b)) ||
              Number(usadosNoPrograma.has(a.id)) - Number(usadosNoPrograma.has(b.id)) ||
              ORDEM_NIVEL[b.nivel] - ORDEM_NIVEL[a.nivel] ||
              a.nome.localeCompare(b.nome),
          )[0];
        if (!novo) continue;
        const falta = Math.ceil((piso - vol()) / porSessao - 1e-9);
        let series = Math.min(MAX_SERIES_POR_NIVEL[nivel], Math.max(MIN_SERIES_ADICIONADO, falta));
        while (series > MIN_SERIES_ADICIONADO && vol() + series * porSessao > teto + 1e-9) series--;
        if (vol() + series * porSessao > teto + 1e-9) continue; // 3 séries não cabem no teto
        dia.itens.push({
          ...parametrosAdicionado(novo, nivel),
          exercicioId: novo.id,
          series,
          adicionado: true,
        });
        adicionou = true;
        break;
      }
      if (!adicionou) break;
    }
  }
  return res;
}

/** Diferença máxima de séries entre o dia mais pesado e o mais leve da mesma divisão. */
export const DIFERENCA_MAXIMA_SERIES = 6;

/**
 * Equilibra os dias da divisão (diferença ≤ DIFERENCA_MAXIMA_SERIES), sem sair da faixa:
 * 1) sobe 1 série no dia mais leve, sem passar do teto do grupo nem do máximo de séries (assim o
 *    dia pesado não perde acessórios à toa);
 * 2) senão, tira 1 série do dia mais pesado (acessório/grupo secundário primeiro), sem deixar o
 *    grupo abaixo do piso nem o exercício abaixo de 2 séries (3 se foi adicionado);
 * 3) senão, remove do dia mais pesado um acessório (ou exercício adicionado) cujo grupo continua
 *    no piso.
 */
export function equilibrarDias(
  dias: readonly DiaPrograma[],
  meta: number,
  nivel: Nivel,
  catalogo: readonly Exercicio[],
): DiaPrograma[] {
  const porId = new Map(catalogo.map((e) => [e.id, e]));
  const grupoDe = (id: string) => porId.get(id)?.grupo;
  const res = dias.map((d) => ({ ...d, itens: d.itens.map((i) => ({ ...i })) }));
  if (res.length < 2) return res;
  const porSessao = meta / res.length;
  const forca = (d: DiaPrograma) => d.itens.filter((i) => !i.aquecimento);
  for (let guarda = 0; guarda < 300; guarda++) {
    const ordem = [...res].sort((a, b) => seriesDoDia(a) - seriesDoDia(b));
    const leve = ordem[0]!;
    const pesado = ordem[ordem.length - 1]!;
    if (seriesDoDia(pesado) - seriesDoDia(leve) <= DIFERENCA_MAXIMA_SERIES) break;
    const vol = volumeSemanal(res, meta, grupoDe);
    const folgaPiso = (i: ItemTreino, menos: number) => {
      const g = grupoDe(i.exercicioId)!;
      return vol[g] - menos * porSessao >= faixaVolume(nivel, g, meta)[0] - 1e-9;
    };
    const principal = (i: ItemTreino) => ehPrincipal(porId.get(i.exercicioId)!);
    const secundario = (i: ItemTreino) => !GRUPOS_PRINCIPAIS.includes(grupoDe(i.exercicioId)!);
    // 1) sobe 1 série no mais leve (mantém os acessórios do dia pesado)
    const sobe = forca(leve)
      .filter((i) => {
        const g = grupoDe(i.exercicioId)!;
        return (
          i.series < MAX_SERIES_POR_NIVEL[nivel] &&
          vol[g] + porSessao <= faixaVolume(nivel, g, meta)[1] + 1e-9
        );
      })
      .sort((a, b) => a.series - b.series || Number(principal(b)) - Number(principal(a)))[0];
    if (sobe) {
      sobe.series++;
      continue;
    }
    // 2) tira 1 série do mais pesado
    const tira = forca(pesado)
      .filter(
        (i) => i.series > (i.adicionado ? MIN_SERIES_ADICIONADO : MIN_SERIES) && folgaPiso(i, 1),
      )
      .sort(
        (a, b) =>
          Number(principal(a)) - Number(principal(b)) ||
          Number(secundario(b)) - Number(secundario(a)) ||
          b.series - a.series,
      )[0];
    if (tira) {
      tira.series--;
      continue;
    }
    // 3) remove um acessório/adicionado do mais pesado (o dia mantém ao menos 2 exercícios)
    const sai =
      forca(pesado).length > 2
        ? forca(pesado)
            .filter((i) => (!principal(i) || i.adicionado) && folgaPiso(i, i.series))
            .sort(
              (a, b) => Number(!!b.adicionado) - Number(!!a.adicionado) || a.series - b.series,
            )[0]
        : undefined;
    if (sai) {
      pesado.itens = pesado.itens.filter((i) => i !== sai);
      continue;
    }
    break;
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
    dias: equilibrarDias(
      ajustarVolume(dias, metaSemanal, nivel, catalogo, equip),
      metaSemanal,
      nivel,
      catalogo,
    ),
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

/** Equipamento que o treino gerado realmente usa (e se há exercícios só com o peso do corpo). */
export function equipamentoUsado(
  programa: Pick<Programa, 'dias'>,
  catalogo: readonly Exercicio[],
  equip: EquipamentoDisponivel,
): { categorias: Equipamento[]; corporal: boolean } {
  const porId = new Map(catalogo.map((e) => [e.id, e]));
  const usadas = new Set<Equipamento>();
  let corporal = false;
  for (const d of programa.dias)
    for (const i of d.itens) {
      const ex = porId.get(i.exercicioId);
      if (!ex || i.aquecimento) continue;
      if (ex.requer.length === 0) corporal = true;
      const usado = ex.requer.find((r) => equip[r]);
      if (usado) usadas.add(usado);
    }
  return { categorias: EQUIPAMENTOS.filter((e) => usadas.has(e)), corporal };
}

/** Exercícios em comum entre dois programas (0 a 1, índice de Jaccard sobre os exercícios). */
export function semelhancaProgramas(a: Pick<Programa, 'dias'>, b: Pick<Programa, 'dias'>): number {
  const ids = (p: Pick<Programa, 'dias'>) =>
    new Set(p.dias.flatMap((d) => d.itens.filter((i) => !i.aquecimento).map((i) => i.exercicioId)));
  const A = ids(a);
  const B = ids(b);
  const uniao = new Set([...A, ...B]).size;
  return uniao === 0 ? 1 : [...A].filter((x) => B.has(x)).length / uniao;
}
