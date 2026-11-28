import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  calendarioMes,
  diasTreinados,
  evolucaoExercicio,
  exerciciosComHistorico,
  minutosExibidosDeMin,
  minutosPorSemana,
  somarMeses,
  volumePorSemana,
  type Sessao,
  type SerieRegistrada,
} from '../../core';
import { exercicio, minimoRepsDe } from '../../data';
import { useApp } from '../contexto';
import { BlocoGrafico, GraficoBarras, GraficoLinha, type Ponto } from '../components/Graficos';
import { Bigorna } from '../svg/Bigorna';
import { IconeVoltar } from '../svg/Icones';

const fmt = (v: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(v);
const diaMes = (ts: number) =>
  new Date(ts).toLocaleDateString('pt-BR', { day: 'numeric', month: 'numeric' });
const diaMesLongo = (ts: number) =>
  new Date(ts).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
const NOME_DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const NOME_DIAS_LONGO = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

function Vazio({ texto }: { texto: string }) {
  return (
    <div className="pilha centro" style={{ padding: 'var(--sp-4) 0' }}>
      <Bigorna expressao="neutro" tamanho={72} />
      <p className="muted pequeno">{texto}</p>
    </div>
  );
}

function Calendario({ sessoes }: { sessoes: Sessao[] }) {
  const hoje = new Date();
  const [mes, setMes] = useState({ ano: hoje.getFullYear(), mes: hoje.getMonth() });
  const semanas = calendarioMes(mes.ano, mes.mes);
  const treinados = diasTreinados(sessoes, mes.ano, mes.mes);
  const nomeMes = new Date(mes.ano, mes.mes, 1).toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  const ehHoje = (d: number) =>
    d === hoje.getDate() && mes.mes === hoje.getMonth() && mes.ano === hoje.getFullYear();
  return (
    <section className="card pilha" aria-labelledby="t-cal">
      <div className="linha entre">
        <button
          type="button"
          className="btn btn--icone"
          aria-label="Mês anterior"
          onClick={() => setMes((m) => somarMeses(m.ano, m.mes, -1))}
        >
          <IconeVoltar />
        </button>
        <h3 id="t-cal" aria-live="polite">
          {nomeMes}
        </h3>
        <button
          type="button"
          className="btn btn--icone"
          aria-label="Próximo mês"
          onClick={() => setMes((m) => somarMeses(m.ano, m.mes, 1))}
        >
          <span style={{ transform: 'scaleX(-1)', display: 'inline-flex' }}>
            <IconeVoltar />
          </span>
        </button>
      </div>
      <table className="calendario">
        <caption className="sr-only">
          Dias com treino em {nomeMes}: {treinados.size}
        </caption>
        <thead>
          <tr>
            {NOME_DIAS.map((d, i) => (
              <th key={i} scope="col" abbr={NOME_DIAS_LONGO[i]}>
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {semanas.map((sem, i) => (
            <tr key={i}>
              {sem.map((d, j) => (
                <td key={j}>
                  {d && (
                    <span
                      className={`calendario__dia ${treinados.has(d) ? 'calendario__dia--treino' : ''} ${ehHoje(d) ? 'calendario__dia--hoje' : ''}`}
                      aria-label={`${d}${treinados.has(d) ? ', treinou' : ''}${ehHoje(d) ? ', hoje' : ''}`}
                    >
                      {d}
                    </span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted pequeno">{treinados.size} dia(s) de treino neste mês.</p>
    </section>
  );
}

function Evolucao({ sessoes, series }: { sessoes: Sessao[]; series: SerieRegistrada[] }) {
  const { config } = useApp();
  const ids = useMemo(() => exerciciosComHistorico(series), [series]);
  // `?ex=<id>` (link do detalhe do exercício na biblioteca) abre já no exercício.
  const [params] = useSearchParams();
  const [escolhido, setEscolhido] = useState<string | undefined>(
    () => params.get('ex') ?? undefined,
  );
  const veioDaBiblioteca = params.has('ex');
  useEffect(() => {
    if (veioDaBiblioteca) document.getElementById('t-evol')?.scrollIntoView({ block: 'start' });
  }, [veioDaBiblioteca]);
  const exId = escolhido && ids.includes(escolhido) ? escolhido : ids[0];
  if (!exId) return <Vazio texto="Registre um treino para ver a evolução de cada exercício." />;
  const min = minimoRepsDe(exId, config);
  const pontos = evolucaoExercicio(exId, sessoes, series, min);
  const inferida = series.some((x) => x.exercicioId === exId && x.faixaInferida);
  const nome = exercicio(exId)?.nome ?? exId;
  const carga: Ponto[] = pontos.map((p) => ({
    rotulo: diaMes(p.inicio),
    rotuloLongo: diaMesLongo(p.inicio),
    valor: p.cargaTrabalho,
  }));
  const volume: Ponto[] = pontos.map((p) => ({
    rotulo: diaMes(p.inicio),
    rotuloLongo: diaMesLongo(p.inicio),
    valor: p.volume,
  }));
  const ultima = pontos[pontos.length - 1];
  return (
    <div className="pilha">
      <label className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <span className="rotulo">Exercício</span>
        <select className="seletor" value={exId} onChange={(e) => setEscolhido(e.target.value)}>
          {ids.map((id) => (
            <option key={id} value={id}>
              {exercicio(id)?.nome ?? id}
            </option>
          ))}
        </select>
      </label>
      {pontos.length < 2 ? (
        <Vazio texto={`Faça ${nome} em pelo menos 2 treinos para ver a evolução.`} />
      ) : (
        <>
          <BlocoGrafico
            titulo="Carga de trabalho"
            pontos={carga}
            unidade="kg"
            rotuloColuna="Sessão"
          >
            <GraficoLinha
              pontos={carga}
              resumo={`${nome}: carga de trabalho em ${pontos.length} sessões, de ${fmt(carga[0]?.valor ?? 0)} a ${fmt(ultima?.cargaTrabalho ?? 0)} kg (maior carga em que o mínimo da faixa daquela sessão foi atingido).`}
            />
            <p className="muted xs">
              Maior carga em que você atingiu o mínimo da faixa de repetições que valia naquela
              sessão. Mudar nível ou meta não altera o passado.
            </p>
            {inferida && (
              <p className="muted xs" data-faixa-inferida>
                Sessões anteriores à versão 0.7.0 usam a faixa da sua divisão na data da
                atualização.
              </p>
            )}
          </BlocoGrafico>
          <BlocoGrafico
            titulo="Volume por sessão"
            pontos={volume}
            unidade="kg"
            rotuloColuna="Sessão"
          >
            <GraficoBarras
              pontos={volume}
              resumo={`${nome}: volume em ${pontos.length} sessões; última sessão ${fmt(ultima?.volume ?? 0)} kg.`}
            />
          </BlocoGrafico>
        </>
      )}
    </div>
  );
}

/** Seção de progresso no topo do Histórico. */
export function Progresso({ sessoes, series }: { sessoes: Sessao[]; series: SerieRegistrada[] }) {
  const [agora] = useState(() => Date.now());
  const semanal = (pts: { semana: number; valor: number }[]): Ponto[] =>
    pts.map((p) => ({
      rotulo: diaMes(p.semana),
      rotuloLongo: `semana de ${diaMesLongo(p.semana)}`,
      valor: p.valor,
    }));
  const minutos = semanal(minutosPorSemana(sessoes, agora));
  const volume = semanal(volumePorSemana(sessoes, series, agora));
  const totalMin = minutos.reduce((a, p) => a + (p.valor ?? 0), 0);
  const totalVol = volume.reduce((a, p) => a + (p.valor ?? 0), 0);
  return (
    <>
      <section className="pilha" aria-labelledby="t-semanas">
        <h2 id="t-semanas">Últimas 8 semanas</h2>
        <BlocoGrafico
          titulo="Minutos por semana"
          pontos={minutos}
          unidade="min"
          rotuloColuna="Semana"
          formatar={minutosExibidosDeMin}
        >
          <GraficoBarras
            pontos={minutos}
            resumo={`Minutos de treino por semana nas últimas 8 semanas: total ${minutosExibidosDeMin(totalMin)} minutos; esta semana ${minutosExibidosDeMin(minutos[7]?.valor ?? 0)}.`}
          />
        </BlocoGrafico>
        <BlocoGrafico titulo="Volume por semana" pontos={volume} unidade="kg" rotuloColuna="Semana">
          <GraficoBarras
            pontos={volume}
            resumo={`Volume (carga × repetições) por semana nas últimas 8 semanas: total ${fmt(totalVol)} kg; esta semana ${fmt(volume[7]?.valor ?? 0)} kg.`}
          />
        </BlocoGrafico>
      </section>
      <section className="pilha" aria-labelledby="t-mes">
        <h2 id="t-mes">Calendário</h2>
        <Calendario sessoes={sessoes} />
      </section>
      <section className="pilha" aria-labelledby="t-evol">
        <h2 id="t-evol">Evolução por exercício</h2>
        <Evolucao sessoes={sessoes} series={series} />
      </section>
    </>
  );
}
