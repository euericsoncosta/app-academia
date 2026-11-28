import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  duracaoEstimadaSeg,
  indiceDiaSemana,
  indiceTreinoDoDia,
  resumoSemana,
  sequenciaSemanas,
} from '../../core';
import { programaDoNivel, programas } from '../../data';
import { useApp } from '../contexto';
import { FaixaSemanal } from '../components/FaixaSemanal';
import { duracaoHumana, saudacao } from '../formato';
import { iniciarTreino } from '../iniciarTreino';

export function Inicio() {
  const { config, sessoes, sessaoAtiva, recarregar } = useApp();
  const nav = useNavigate();
  const [agora] = useState(() => Date.now());
  const programa = programaDoNivel(config.nivel);
  const idx = indiceTreinoDoDia(programa, sessoes);
  const dia = programa.dias[idx]!;
  const semana = resumoSemana(sessoes, agora);
  const seq = sequenciaSemanas(sessoes, config.metaSemanal, agora);
  const ativo = sessaoAtiva
    ? programas.find((p) => p.id === sessaoAtiva.programaId)?.dias[sessaoAtiva.dia]
    : undefined;

  async function comecar() {
    await iniciarTreino(programa, idx, config);
    await recarregar();
    nav('/player');
  }

  return (
    <main className="tela">
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="muted">{saudacao()}</p>
        <h1>{dia.chamada}</h1>
      </header>

      {sessaoAtiva && (
        <section className="card card--alerta pilha" aria-label="Treino em andamento">
          <p className="rotulo">Treino em andamento</p>
          <h3>{ativo?.titulo ?? 'Treino'}</h3>
          <p className="muted pequeno">
            {sessaoAtiva.registradas.length} séries feitas. Continue de onde parou.
          </p>
          <Link className="btn btn--principal" to="/player">
            Continuar treino
          </Link>
        </section>
      )}

      <section className="card card--destaque pilha" aria-labelledby="t-hoje">
        <p className="rotulo">Treino do dia · {programa.nome}</p>
        <h2 id="t-hoje">
          {dia.titulo} <span className="muted">·</span> {dia.foco}
        </h2>
        <p className="muted pequeno">
          {dia.itens.length} exercícios · ~
          {duracaoHumana(duracaoEstimadaSeg(dia, config.ajusteDescanso))}
        </p>
        {!sessaoAtiva && (
          <button className="btn btn--principal" onClick={comecar}>
            Começar treino
          </button>
        )}
        <Link className="btn btn--fantasma" to={`/treino/${idx}`}>
          Ver exercícios
        </Link>
      </section>

      <section className="card pilha" aria-labelledby="t-semana">
        <div className="linha entre">
          <h3 id="t-semana">Sua semana</h3>
          <span className="muted pequeno">meta: {config.metaSemanal} dias</span>
        </div>
        <FaixaSemanal dias={semana.dias} hoje={indiceDiaSemana(agora)} />
      </section>

      <section className="contadores" aria-label="Resumo">
        <div className="card contador">
          <span className="num">
            {semana.treinos}
            <span className="muted" style={{ fontSize: 'var(--fs-md)' }}>
              /{config.metaSemanal}
            </span>
          </span>
          <span className="rotulo">Treinos</span>
        </div>
        <div className="card contador">
          <span className="num">{semana.minutos}</span>
          <span className="rotulo">Minutos</span>
        </div>
        <div className="card contador">
          <span className="num">{seq}</span>
          <span className="rotulo">{seq === 1 ? 'Semana' : 'Semanas'} na meta</span>
        </div>
      </section>
    </main>
  );
}
