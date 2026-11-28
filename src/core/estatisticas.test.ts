import { describe, expect, it } from 'vitest';
import {
  calendarioMes,
  diasTreinados,
  evolucaoExercicio,
  exerciciosComHistorico,
  minutosExibidos,
  minutosExibidosDeMin,
  minutosPorSemana,
  somarMeses,
  ultimasSemanas,
  volumePorSemana,
} from './estatisticas';
import { inicioDaSemana } from './datas';
import type { Sessao, SerieRegistrada } from './tipos';

const sessao = (id: string, data: Date, duracaoSeg = 3600): Sessao => ({
  id,
  programaId: 'p',
  dia: 0,
  inicio: data.getTime(),
  fim: data.getTime() + duracaoSeg * 1000,
  duracaoSeg,
});
const serie = (
  sessaoId: string,
  exercicioId: string,
  cargaKg: number,
  reps: number,
  numero = 1,
): SerieRegistrada => ({
  sessaoId,
  exercicioId,
  numero,
  reps,
  cargaKg,
});

describe('semanas', () => {
  const agora = new Date(2027, 0, 6, 12).getTime(); // quarta, 6/jan/2027
  it('8 semanas em ordem, a atual por último, atravessando a virada do ano', () => {
    const s = ultimasSemanas(agora, 8);
    expect(s).toHaveLength(8);
    expect(s[7]).toBe(inicioDaSemana(agora));
    expect(new Date(s[0]!).getFullYear()).toBe(2026);
    for (let i = 1; i < 8; i++) expect(s[i]! > s[i - 1]!).toBe(true);
  });
  it('minutos e volume por semana', () => {
    const sessoes = [
      sessao('a', new Date(2027, 0, 4, 10), 1800),
      sessao('b', new Date(2027, 0, 5, 10), 2700),
      sessao('c', new Date(2026, 11, 29, 10), 3600),
      sessao('velha', new Date(2026, 5, 1, 10), 3600),
    ];
    const series = [serie('a', 'x', 20, 10), serie('b', 'x', 10, 10), serie('c', 'x', 50, 2)];
    const m = minutosPorSemana(sessoes, agora);
    expect(m[7]!.valor).toBe(75);
    expect(m[6]!.valor).toBe(60);
    expect(m.reduce((a, p) => a + p.valor, 0)).toBe(135); // a sessão de junho fica de fora
    const v = volumePorSemana(sessoes, series, agora);
    expect(v[7]!.valor).toBe(300);
    expect(v[6]!.valor).toBe(100);
  });
});

describe('calendário', () => {
  it('fevereiro de 2027 começa numa segunda e tem 28 dias', () => {
    const c = calendarioMes(2027, 1);
    expect(c[0]![0]).toBe(1);
    expect(c.flat().filter((d) => d !== null)).toHaveLength(28);
    expect(c.every((sem) => sem.length === 7)).toBe(true);
  });
  it('janeiro de 2027 começa numa sexta (4 vazios antes)', () => {
    expect(calendarioMes(2027, 0)[0]).toEqual([null, null, null, null, 1, 2, 3]);
  });
  it('dias treinados só do mês pedido; virada de mês e de ano', () => {
    const sessoes = [sessao('a', new Date(2026, 11, 31, 20)), sessao('b', new Date(2027, 0, 1, 8))];
    expect([...diasTreinados(sessoes, 2026, 11)]).toEqual([31]);
    expect([...diasTreinados(sessoes, 2027, 0)]).toEqual([1]);
    expect(somarMeses(2026, 11, 1)).toEqual({ ano: 2027, mes: 0 });
    expect(somarMeses(2027, 0, -1)).toEqual({ ano: 2026, mes: 11 });
  });
});

describe('evolução por exercício', () => {
  const sessoes = [
    sessao('s1', new Date(2027, 0, 1)),
    sessao('s2', new Date(2027, 0, 3)),
    sessao('s3', new Date(2027, 0, 5)),
  ];
  const series = [
    serie('s1', 'supino', 20, 12, 1),
    serie('s1', 'supino', 20, 11, 2),
    serie('s2', 'supino', 25, 9, 1), // abaixo do mínimo (10): não é carga de trabalho
    serie('s2', 'supino', 22.5, 10, 2),
    serie('s3', 'remada', 30, 12),
  ];
  it('carga de trabalho = maior carga que atingiu o mínimo da faixa; volume por sessão', () => {
    expect(evolucaoExercicio('supino', sessoes, series, 10)).toEqual([
      { sessaoId: 's1', inicio: sessoes[0]!.inicio, cargaTrabalho: 20, volume: 460 },
      { sessaoId: 's2', inicio: sessoes[1]!.inicio, cargaTrabalho: 22.5, volume: 450 },
    ]);
  });
  it('nenhuma série no mínimo: carga de trabalho nula (o ponto não entra no gráfico)', () => {
    expect(evolucaoExercicio('supino', sessoes, series, 13).map((p) => p.cargaTrabalho)).toEqual([
      null,
      null,
    ]);
  });
  it('exercícios com histórico, do mais frequente ao menos', () => {
    expect(exerciciosComHistorico(series)).toEqual(['supino', 'remada']);
  });
});

describe('minutos abaixo de 1', () => {
  it('nunca arredonda uma sessão curta para 0', () => {
    expect(minutosExibidos(0)).toBe('0');
    expect(minutosExibidos(1)).toBe('<1');
    expect(minutosExibidos(29)).toBe('<1');
    expect(minutosExibidos(59)).toBe('<1');
    expect(minutosExibidos(60)).toBe('1');
    expect(minutosExibidos(89)).toBe('1');
    expect(minutosExibidos(150)).toBe('3');
    expect(minutosExibidosDeMin(0.4)).toBe('<1');
    expect(minutosExibidosDeMin(75)).toBe('75');
  });
  it('semana com 20 s de treino fica > 0 no gráfico e aparece como "<1"', () => {
    const agora = new Date(2027, 0, 6, 12).getTime();
    const m = minutosPorSemana([sessao('curta', new Date(2027, 0, 5, 10), 20)], agora);
    expect(m[7]!.valor).toBeGreaterThan(0);
    expect(m[7]!.valor).toBeLessThan(1);
    expect(minutosExibidosDeMin(m[7]!.valor)).toBe('<1');
    expect(m[6]!.valor).toBe(0);
  });
});
