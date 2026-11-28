import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  adiarLembreteBackup,
  deveLembrarBackup,
  duracaoEstimadaSeg,
  indiceDiaSemana,
  deveOferecerVariacao,
  indiceTreinoDoDia,
  manterVariacao,
  novaVariacao,
  minutosExibidos,
  resumoSemana,
  sequenciaSemanas,
} from '../../core';
import { programaAtual, programaDaSessao } from '../../data';
import { useApp } from '../contexto';
import { FaixaSemanal } from '../components/FaixaSemanal';
import { duracaoHumana, saudacao } from '../formato';
import { iniciarTreino } from '../iniciarTreino';
import { exportarBackup } from '../exportarBackup';

export function Inicio() {
  const { config, sessoes, sessaoAtiva, recarregar, salvarConfig } = useApp();
  const nav = useNavigate();
  const [agora] = useState(() => Date.now());
  const programa = programaAtual(config);
  const idx = indiceTreinoDoDia(programa, sessoes, config.divisaoDesde);
  const oferecerVariacao = deveOferecerVariacao(
    sessoes,
    programa.id,
    config.cicloDesde ?? config.divisaoDesde,
    agora,
  );
  const dia = programa.dias[idx]!;
  const semana = resumoSemana(sessoes, agora);
  const seq = sequenciaSemanas(sessoes, config.metaSemanal, agora);
  const ativo = sessaoAtiva
    ? programaDaSessao(sessaoAtiva.programaId)?.dias[sessaoAtiva.dia]
    : undefined;

  const lembrarBackup = deveLembrarBackup(sessoes.length, config, agora);

  async function exportar() {
    await exportarBackup();
    await salvarConfig({ ultimoBackup: Date.now() });
  }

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

      {oferecerVariacao && (
        <section className="card pilha" aria-labelledby="t-variacao" data-oferta-variacao>
          <h2 id="t-variacao" className="h3">
            Nova variação disponível
          </h2>
          <p className="muted pequeno">
            Você completou 6 semanas nesta divisão. Os exercícios principais ficam; os acessórios
            trocam por outros do mesmo grupo e do mesmo movimento.
          </p>
          <button
            className="btn btn--principal"
            onClick={() =>
              void salvarConfig(novaVariacao(config, Date.now()), { depoisDeGravar: true })
            }
          >
            Aceitar nova variação
          </button>
          <button
            className="btn btn--fantasma"
            onClick={() => void salvarConfig(manterVariacao(Date.now()), { depoisDeGravar: true })}
          >
            Manter os exercícios
          </button>
        </section>
      )}

      {config.avisoRetroativo !== null && (
        <p className="aviso-discreto linha entre" role="status" data-aviso-retroativo>
          <span>
            Você já tinha {config.avisoRetroativo}{' '}
            {config.avisoRetroativo === 1 ? 'conquista' : 'conquistas'}.{' '}
            <Link to="/conquistas" onClick={() => void salvarConfig({ avisoRetroativo: null })}>
              Ver
            </Link>
          </span>
          <button
            type="button"
            className="btn btn--fantasma btn--compacto"
            aria-label="Dispensar aviso de conquistas"
            onClick={() => void salvarConfig({ avisoRetroativo: null })}
          >
            Ok
          </button>
        </p>
      )}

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

      {lembrarBackup && (
        <section className="card pilha" aria-labelledby="t-backup">
          <h2 id="t-backup" className="h3">
            Hora do backup
          </h2>
          <p className="muted pequeno">
            Você já tem {sessoes.length} treinos salvos só neste aparelho. Exporte um backup para
            não perder seu histórico.
          </p>
          <button className="btn btn--largo" onClick={exportar}>
            Exportar backup
          </button>
          <button
            className="btn btn--fantasma"
            onClick={() =>
              salvarConfig({ lembreteBackupAdiadoAte: adiarLembreteBackup(Date.now()) })
            }
          >
            Lembrar em 14 dias
          </button>
        </section>
      )}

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
          <span className="num">{minutosExibidos(semana.segundos)}</span>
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
