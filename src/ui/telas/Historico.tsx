import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { volumeTotalKg, type SerieRegistrada, type Sessao } from '../../core';
import { exercicio, programaDaSessao } from '../../data';
import { repo } from '../../storage';
import { useApp } from '../contexto';
import { Bigorna } from '../svg/Bigorna';
import { IconeVoltar } from '../svg/Icones';
import { dataCurta, duracaoHumana, kg, numero } from '../formato';
import { Progresso } from './Progresso';

const tituloDia = (s: Sessao) => {
  const d = programaDaSessao(s.programaId)?.dias[s.dia];
  return d ? `${d.titulo} · ${d.foco}` : 'Treino';
};

export function Historico() {
  const { sessoes } = useApp();
  const [series, setSeries] = useState<SerieRegistrada[]>([]);
  useEffect(() => {
    void repo.listarSeries().then(setSeries);
  }, [sessoes]);
  const porSessao = useMemo(() => {
    const m = new Map<string, SerieRegistrada[]>();
    for (const s of series) m.set(s.sessaoId, [...(m.get(s.sessaoId) ?? []), s]);
    return m;
  }, [series]);

  return (
    <main className="tela">
      <h1>Histórico e progresso</h1>
      {sessoes.length > 0 && <Progresso sessoes={sessoes} series={series} />}
      {sessoes.length > 0 && <h2>Sessões</h2>}
      {sessoes.length === 0 ? (
        <section className="card pilha centro" style={{ padding: 'var(--sp-8) var(--sp-4)' }}>
          <Bigorna expressao="cansado" tamanho={120} />
          <h2 className="h3">Nada por aqui ainda</h2>
          <p className="muted">A primeira série é a mais difícil. Depois vira hábito.</p>
          <Link to="/" className="btn btn--principal">
            Ir para o treino do dia
          </Link>
        </section>
      ) : (
        <ul className="lista">
          {sessoes.map((s) => {
            const ss = porSessao.get(s.id) ?? [];
            return (
              <li key={s.id}>
                <Link
                  to={`/historico/${s.id}`}
                  className="card card--link pilha"
                  style={{ gap: 'var(--sp-1)' }}
                >
                  <span className="rotulo">{dataCurta(s.inicio)}</span>
                  <h3>{tituloDia(s)}</h3>
                  <span className="muted pequeno">
                    {duracaoHumana(s.duracaoSeg)} · {ss.length} séries · {kg(volumeTotalKg(ss))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}

export function HistoricoDetalhe() {
  const { id = '' } = useParams();
  const [dados, setDados] = useState<
    { sessao: Sessao; series: SerieRegistrada[] } | null | undefined
  >();
  useEffect(() => {
    void repo.obterSessao(id).then(setDados);
  }, [id]);

  const grupos = useMemo(() => {
    const m = new Map<string, SerieRegistrada[]>();
    for (const s of dados?.series ?? []) m.set(s.exercicioId, [...(m.get(s.exercicioId) ?? []), s]);
    return [...m.entries()];
  }, [dados]);

  return (
    <main className="tela">
      <Link to="/historico" className="btn btn--fantasma voltar">
        <IconeVoltar /> Histórico
      </Link>
      {dados === null && <p className="muted">Sessão não encontrada.</p>}
      {dados && (
        <>
          <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
            <p className="rotulo">
              {new Date(dados.sessao.inicio).toLocaleString('pt-BR', {
                dateStyle: 'full',
                timeStyle: 'short',
              })}
            </p>
            <h1>{tituloDia(dados.sessao)}</h1>
            <p className="muted pequeno">
              {duracaoHumana(dados.sessao.duracaoSeg)} · {dados.series.length} séries ·{' '}
              {kg(volumeTotalKg(dados.series))}
            </p>
          </header>
          <ul className="lista">
            {grupos.map(([exId, ss]) => (
              <li key={exId} className="card pilha">
                <h2 className="h3">{exercicio(exId)?.nome ?? exId}</h2>
                <table className="tabela">
                  <thead>
                    <tr>
                      <th scope="col">Série</th>
                      <th scope="col">Carga</th>
                      <th scope="col">Reps</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...ss]
                      .sort((a, b) => a.numero - b.numero)
                      .map((s) => (
                        <tr key={s.numero}>
                          <td className="num">{s.numero}</td>
                          <td className="num">{numero(s.cargaKg)} kg</td>
                          <td className="num">{s.reps}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}
