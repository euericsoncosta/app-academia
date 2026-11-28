/**
 * Histórico estável: a faixa de repetições é gravada em cada série. Mudar o nível (ou a meta)
 * troca a divisão atual, mas não pode mudar gráficos nem sugestões das sessões antigas.
 */
import { describe, expect, it } from 'vitest';
import {
  CONFIG_PADRAO,
  type Config,
  type ItemTreino,
  type Sessao,
  type SerieRegistrada,
} from './tipos';
import { iniciarPlayer, reduzirPlayer, type EstadoPlayer } from './player';
import { evolucaoExercicio } from './estatisticas';
import { sugerirCarga, type SessaoDoExercicio } from './progressao';
import { preencherFaixas } from './faixas';
import { exercicio, faixaVigenteDe, minimoRepsDe } from '../data';

const EX = 'leg-press-45';
const iniciante: Config = { ...CONFIG_PADRAO, nivel: 'iniciante', metaSemanal: 3 };
const avancado: Config = { ...iniciante, nivel: 'avancado' };
const INC = CONFIG_PADRAO.incrementos;

/** Item do leg press na divisão vigente da config (como o player recebe). */
function itemDe(config: Config): ItemTreino {
  const faixa = faixaVigenteDe(EX, config);
  if (!faixa) throw new Error('leg press sem faixa');
  return { exercicioId: EX, series: 3, reps: faixa, descansoSeg: 0 };
}

/** Registra uma sessão pelo player real, com as reps e a carga dadas. */
function treinar(id: string, inicio: number, config: Config, reps: number[], cargaKg: number) {
  let e: EstadoPlayer = iniciarPlayer({
    sessaoId: id,
    programaId: 'p',
    dia: 0,
    itens: [itemDe(config)],
    agora: inicio,
  });
  for (const r of reps)
    e = reduzirPlayer(e, { tipo: 'CONCLUIR_SERIE', reps: r, cargaKg, agora: inicio });
  const sessao: Sessao = {
    id,
    programaId: 'p',
    dia: 0,
    inicio,
    fim: inicio + 60_000,
    duracaoSeg: 60,
  };
  return { sessao, series: e.registradas };
}

function historico(sessoes: Sessao[], series: SerieRegistrada[]): SessaoDoExercicio[] {
  return sessoes.map((s) => ({
    inicio: s.inicio,
    series: series.filter((x) => x.sessaoId === s.id),
  }));
}

describe('histórico estável (faixa gravada na série)', () => {
  it('o leg press tem faixas diferentes no iniciante e no avançado (pré-condição do teste)', () => {
    expect(faixaVigenteDe(EX, iniciante)).toEqual([10, 12]);
    expect(faixaVigenteDe(EX, avancado)).toEqual([8, 10]);
  });

  it('o player grava a faixa vigente em cada série', () => {
    const { series } = treinar('a', 1, iniciante, [10, 10, 10], 40);
    expect(series).toHaveLength(3);
    for (const s of series) {
      expect(s.repsMin).toBe(10);
      expect(s.repsMax).toBe(12);
      expect(s.faixaInferida).toBeUndefined();
    }
  });

  it('mudar o nível não muda gráficos nem sugestão das sessões antigas', () => {
    const ex = exercicio(EX)!;
    // Iniciante [10, 12]: duas sessões com 10 reps (no mínimo, longe do topo) e uma com 9.
    const t1 = treinar('s1', 1000, iniciante, [10, 10, 10], 40);
    const t2 = treinar('s2', 2000, iniciante, [10, 10, 10], 40);
    const sessoes = [t1.sessao, t2.sessao];
    const series = [...t1.series, ...t2.series];

    const antesSug = sugerirCarga(itemDe(iniciante), ex, historico(sessoes, series), INC);
    const antesEvol = evolucaoExercicio(EX, sessoes, series, minimoRepsDe(EX, iniciante));
    expect(antesSug).toBeNull(); // 10 reps não é o topo (12) do iniciante
    expect(antesEvol.map((p) => p.cargaTrabalho)).toEqual([40, 40]);

    const t3 = treinar('s3', 3000, iniciante, [9, 9, 9], 45);
    const sessoes3 = [...sessoes, t3.sessao];
    const series3 = [...series, ...t3.series];
    const antesEvol3 = evolucaoExercicio(EX, sessoes3, series3, minimoRepsDe(EX, iniciante));
    expect(antesEvol3.map((p) => p.cargaTrabalho)).toEqual([40, 40, null]); // 9 < 10

    // Usuário muda para avançado: a divisão atual passa a pedir [8, 10].
    const depoisSug = sugerirCarga(itemDe(avancado), ex, historico(sessoes, series), INC);
    const depoisEvol = evolucaoExercicio(EX, sessoes, series, minimoRepsDe(EX, avancado));
    const depoisEvol3 = evolucaoExercicio(EX, sessoes3, series3, minimoRepsDe(EX, avancado));
    expect(depoisSug).toEqual(antesSug);
    expect(depoisEvol).toEqual(antesEvol);
    expect(depoisEvol3).toEqual(antesEvol3);

    // Prova de que o teste distingue: lendo a faixa ATUAL (séries sem faixa), tudo mudaria.
    const semFaixa = series3.map(({ repsMin: _a, repsMax: _b, ...s }) => s);
    const semFaixa2 = semFaixa.filter((s) => s.sessaoId !== 's3');
    expect(sugerirCarga(itemDe(avancado), ex, historico(sessoes, semFaixa2), INC)?.tipo).toBe(
      'subir',
    );
    expect(
      evolucaoExercicio(EX, sessoes3, semFaixa, minimoRepsDe(EX, avancado)).map(
        (p) => p.cargaTrabalho,
      ),
    ).toEqual([40, 40, 45]);
  });

  it('sessões novas, depois da mudança, usam a faixa nova', () => {
    const ex = exercicio(EX)!;
    const velhas = [
      treinar('v1', 1, iniciante, [10, 10, 10], 40),
      treinar('v2', 2, iniciante, [10, 10, 10], 40),
    ];
    const novas = [
      treinar('n1', 3, avancado, [10, 10, 10], 40),
      treinar('n2', 4, avancado, [10, 10, 10], 40),
    ];
    expect(novas[0]!.series[0]!.repsMax).toBe(10);
    const todas = [...velhas, ...novas];
    const h = historico(
      todas.map((t) => t.sessao),
      todas.flatMap((t) => t.series),
    );
    // As 2 últimas (avançado) chegaram ao topo da faixa delas: subir.
    expect(sugerirCarga(itemDe(avancado), ex, h, INC)).toMatchObject({
      tipo: 'subir',
      cargaKg: 45,
    });
  });

  it('migração: preenche uma única vez e marca como inferida', () => {
    const antigas: SerieRegistrada[] = [
      { sessaoId: 'a', exercicioId: EX, numero: 1, reps: 10, cargaKg: 40 },
      { sessaoId: 'a', exercicioId: 'desconhecido', numero: 1, reps: 7, cargaKg: 5 },
      { sessaoId: 'b', exercicioId: EX, numero: 1, reps: 9, cargaKg: 40, repsMin: 8, repsMax: 10 },
    ];
    const uma = preencherFaixas(antigas, (id) => faixaVigenteDe(id, iniciante));
    expect(uma[0]).toMatchObject({ repsMin: 10, repsMax: 12, faixaInferida: true });
    expect(uma[1]).toMatchObject({ repsMin: 7, repsMax: 7, faixaInferida: true });
    expect(uma[2]).toBe(antigas[2]); // já tinha faixa: intocada
    // Rodar de novo, mesmo com outro nível, não muda nada.
    expect(preencherFaixas(uma, (id) => faixaVigenteDe(id, avancado))).toEqual(uma);
  });
});
