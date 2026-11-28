import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { aquecimentoAtivo, duracaoEstimadaSeg, formatarReps } from '../../core';
import { aquecimento, exercicio, programaAtual } from '../../data';
import { useApp } from '../contexto';
import { duracaoHumana } from '../formato';
import { iniciarTreino } from '../iniciarTreino';
import { IlustracaoGrupo } from '../svg/IlustracaoGrupo';
import { FiguraExercicio } from '../animacao/FiguraExercicio';
import { temAnimacao } from '../../data/animacoes/ids';
import { IconeVoltar } from '../svg/Icones';
import { Dialogo } from '../components/Dialogo';
import { repo } from '../../storage';
import { textosDe } from '../../data/textos';

export function Previa() {
  const { dia: diaParam } = useParams();
  const { config, sessaoAtiva, recarregar } = useApp();
  const nav = useNavigate();
  const [confirmar, setConfirmar] = useState(false);
  const programa = programaAtual(config);
  const idx = Number(diaParam);
  const dia = programa.dias[idx];
  if (!dia) return <Navigate to="/treinos" replace />;

  async function comecar() {
    if (sessaoAtiva) await repo.limparSessaoAtiva();
    await iniciarTreino(programa, idx, config);
    await recarregar();
    nav('/player');
  }

  return (
    <main className="tela">
      <Link to="/treinos" className="btn btn--fantasma voltar" aria-label="Voltar para treinos">
        <IconeVoltar /> Treinos
      </Link>
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">{programa.nome}</p>
        <h1>{dia.titulo}</h1>
        <p>{dia.foco}</p>
        <p className="muted pequeno">
          {dia.itens.length} exercícios · {dia.itens.reduce((a, i) => a + i.series, 0)} séries · ~
          {duracaoHumana(
            duracaoEstimadaSeg(dia, config.ajusteDescanso) +
              (aquecimentoAtivo(config) ? aquecimento.reduce((a, p) => a + p.tempoSeg, 0) : 0),
          )}
        </p>
      </header>

      {aquecimentoAtivo(config) && (
        <section className="card pilha" aria-labelledby="t-aquecimento">
          <h2 className="h3" id="t-aquecimento">
            Aquecimento
          </h2>
          <ul className="lista" style={{ gap: 'var(--sp-1)' }}>
            {aquecimento.map((p) => (
              <li key={p.id} className="linha entre">
                <span>{p.nome}</span>
                <span className="num muted">{duracaoHumana(p.tempoSeg)}</span>
              </li>
            ))}
          </ul>
          <p className="muted pequeno">Dá para desligar no Perfil.</p>
        </section>
      )}

      <ol className="lista">
        {dia.itens.map((item, i) => {
          const ex = exercicio(item.exercicioId);
          if (!ex) return null;
          return (
            <li key={item.exercicioId} className="card pilha">
              {temAnimacao(ex.id) && (
                <FiguraExercicio exercicioId={ex.id} grupo={ex.grupo} largura={320} />
              )}
              <div className="item-ex">
                {!temAnimacao(ex.id) && (
                  <div className="item-ex__fig">
                    <IlustracaoGrupo grupo={ex.grupo} tamanho={48} />
                  </div>
                )}
                <div className="pilha cresce" style={{ gap: 2 }}>
                  <span className="rotulo">
                    {i + 1}. {ex.grupo}
                  </span>
                  <h2 className="h3">{ex.nome}</h2>
                  <span className="num" style={{ fontSize: 'var(--fs-lg)' }}>
                    {item.series} × {formatarReps(item)}{' '}
                    <span
                      className="muted pequeno"
                      style={{ fontFamily: 'var(--font-body)', fontWeight: 400 }}
                    >
                      · descanso {item.descansoSeg}s
                    </span>
                  </span>
                </div>
              </div>
              <details>
                <summary>Como fazer</summary>
                <ol>
                  {textosDe(ex.id).instrucoes.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ol>
                <p className="dica">{textosDe(ex.id).dica}</p>
              </details>
            </li>
          );
        })}
      </ol>

      <div
        className="rodape-fixo"
        style={{ bottom: 'calc(var(--nav-height) + var(--sp-4) + env(safe-area-inset-bottom))' }}
      >
        <button
          className="btn btn--principal"
          onClick={() => (sessaoAtiva ? setConfirmar(true) : comecar())}
        >
          Começar treino
        </button>
      </div>

      <Dialogo
        aberto={confirmar}
        titulo="Treino em andamento"
        onFechar={() => setConfirmar(false)}
        acoes={
          <>
            <Link className="btn btn--principal" to="/player">
              Continuar o atual
            </Link>
            <button className="btn btn--perigo" onClick={comecar}>
              Descartar e começar este
            </button>
          </>
        }
      >
        <p className="muted">
          Você tem um treino não finalizado. As séries dele ainda não foram salvas.
        </p>
      </Dialogo>
    </main>
  );
}
