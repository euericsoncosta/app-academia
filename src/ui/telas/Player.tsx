import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  formatarReps,
  itemAtual,
  preenchimento,
  reduzirPlayer,
  alternativasParaUsuario,
  segundosCronometro,
  segundosRestantes,
  contagemRegressiva,
  falasDaTransicao,
  sessaoDoPlayer,
  sugerirCarga,
  totalSeries,
  vozAtiva,
  type EstadoPlayer,
  type EventoPlayer,
  type SerieRegistrada,
  type SessaoDoExercicio,
} from '../../core';
import { exercicio, exercicios, passoAquecimento, programaDaSessao } from '../../data';
import { repo } from '../../storage';
import { textosDe } from '../../data/textos';
import { criarTelaLigada, som, vibracao, voz } from '../../platform';
import { useApp } from '../contexto';
import { kg, mmss, numero } from '../formato';
import { Dialogo } from '../components/Dialogo';
import { IlustracaoGrupo } from '../svg/IlustracaoGrupo';
import { Bigorna } from '../svg/Bigorna';
import { FiguraExercicio } from '../animacao/FiguraExercicio';
import { temAnimacao } from '../../data/animacoes/ids';
import { IconeFechar, IconeMais, IconeMenos } from '../svg/Icones';

const RAIO = 45;
const CIRC = 2 * Math.PI * RAIO;

function Stepper(props: {
  id: string;
  rotulo: string;
  valor: string;
  passo: number;
  decimal?: boolean;
  onMudar(v: string): void;
}) {
  const n = Number(props.valor.replace(',', '.')) || 0;
  const ajustar = (d: number) => props.onMudar(String(Math.max(0, Math.round((n + d) * 10) / 10)));
  return (
    <div className="pilha" style={{ gap: 'var(--sp-1)' }}>
      <label htmlFor={props.id} className="rotulo">
        {props.rotulo}
      </label>
      <div className="stepper">
        <button
          type="button"
          className="btn btn--icone"
          aria-label={`Diminuir ${props.rotulo}`}
          onClick={() => ajustar(-props.passo)}
        >
          <IconeMenos />
        </button>
        <input
          id={props.id}
          type="number"
          inputMode={props.decimal ? 'decimal' : 'numeric'}
          min={0}
          step={props.decimal ? 0.5 : 1}
          value={props.valor}
          onChange={(e) => props.onMudar(e.target.value)}
          onFocus={(e) => e.target.select()}
        />
        <button
          type="button"
          className="btn btn--icone"
          aria-label={`Aumentar ${props.rotulo}`}
          onClick={() => ajustar(props.passo)}
        >
          <IconeMais />
        </button>
      </div>
    </div>
  );
}

export function Player() {
  const { config, recarregar } = useApp();
  const nav = useNavigate();
  const [estado, setEstado] = useState<EstadoPlayer | null>(null);
  const [agora, setAgora] = useState(() => Date.now());
  const [anteriores, setAnteriores] = useState<Record<string, SerieRegistrada[]>>({});
  const [historicos, setHistoricos] = useState<Record<string, SessaoDoExercicio[]>>({});
  const [carga, setCarga] = useState('0');
  const [reps, setReps] = useState('10');
  const [sair, setSair] = useState(false);
  const [aviso, setAviso] = useState('');
  const ultimoEvento = useRef<EventoPlayer['tipo'] | null>(null);
  const faseAnterior = useRef<EstadoPlayer['fase'] | null>(null);
  const exIdxAnterior = useRef<number | null>(null);
  const [trocar, setTrocar] = useState(false);
  const preenchido = useRef('');
  const cargaFalada = useRef<{ chave: string; carga: number } | null>(null);
  const vozAnterior = useRef<EstadoPlayer | null>(null);
  const restanteAnterior = useRef(0);
  const finalizando = useRef(false);

  const despachar = useCallback((ev: EventoPlayer) => {
    ultimoEvento.current = ev.tipo;
    setEstado((e) => (e ? reduzirPlayer(e, ev) : e));
  }, []);

  // Carrega a sessão ativa (retomada após fechar a aba). Um TICK corrige descanso já vencido.
  useEffect(() => {
    let vivo = true;
    void repo.obterSessaoAtiva().then((e) => {
      if (!vivo) return;
      if (!e) {
        nav('/', { replace: true });
        return;
      }
      faseAnterior.current = null;
      setEstado(reduzirPlayer(e, { tipo: 'TICK', agora: Date.now() }));
    });
    return () => {
      vivo = false;
    };
  }, [nav]);

  // Tela ligada durante o treino.
  useEffect(() => {
    const tela = criarTelaLigada();
    void tela.ativar();
    return () => void tela.liberar();
  }, []);

  // Relógio do descanso: o tempo vem de timestamps, o intervalo só redesenha.
  const fase = estado?.fase;
  const cronoAtivo = !!estado?.cronometroFim;
  useEffect(() => {
    if (fase !== 'descanso' && !cronoAtivo) return;
    const tick = () => {
      const t = Date.now();
      setAgora(t);
      despachar({ tipo: 'TICK', agora: t });
    };
    tick();
    const id = window.setInterval(tick, 250);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [fase, cronoAtivo, despachar]);

  // Persistência + alertas de fim de descanso + finalização.
  useEffect(() => {
    if (!estado) return;
    const antes = faseAnterior.current;
    faseAnterior.current = estado.fase;
    const idxAntes = exIdxAnterior.current;
    exIdxAnterior.current = estado.exIdx;
    if (
      idxAntes !== null &&
      idxAntes !== estado.exIdx &&
      ultimoEvento.current === 'TICK' &&
      estado.itens[idxAntes]?.aquecimento
    ) {
      if (config.som) som.bipe(2);
      if (config.vibracao) vibracao.vibrar([150]);
      setAviso('Aquecimento concluído.');
    }

    if (antes === 'descanso' && estado.fase === 'exercicio' && ultimoEvento.current === 'TICK') {
      if (config.som) som.bipe(3);
      if (config.vibracao) vibracao.vibrar([200, 100, 200]);
      setAviso('Descanso encerrado. Bora.');
    }

    if (estado.fase !== 'fim') {
      if (!finalizando.current) void repo.salvarSessaoAtiva(estado);
      return;
    }
    if (finalizando.current) return;
    finalizando.current = true;
    void (async () => {
      if (estado.registradas.length === 0) {
        await repo.limparSessaoAtiva();
        await recarregar();
        nav('/', { replace: true });
        return;
      }
      await repo.salvarSessao(
        sessaoDoPlayer({ ...estado, fim: estado.fim ?? Date.now() }, config.metaSemanal),
        estado.registradas,
      );
      await repo.limparSessaoAtiva();
      await recarregar();
      nav(`/fim/${estado.sessaoId}`, { replace: true });
    })();
  }, [estado, config.som, config.vibracao, config.metaSemanal, nav, recarregar]);

  // Pré-preenche carga e reps quando muda o exercício ou a série.
  const item = estado ? itemAtual(estado) : undefined;
  const exId = item?.exercicioId;
  useEffect(() => {
    if (!exId || anteriores[exId]) return;
    void Promise.all([repo.obterUltimasCargas(exId), repo.obterHistoricoExercicio(exId, 3)]).then(
      ([s, h]) => {
        setHistoricos((m) => ({ ...m, [exId]: h }));
        setAnteriores((m) => ({ ...m, [exId]: s }));
      },
    );
  }, [exId, anteriores]);

  // Sugestão de progressão (só com o histórico DESTE exercício).
  const exItem = exId ? exercicio(exId) : undefined;
  const sugestao =
    item && exItem && historicos[exItem.id]
      ? sugerirCarga(item, exItem, historicos[exItem.id]!, config.incrementos)
      : null;
  // As decisões ficam no estado do player (persistem ao retomar e vão para a sessão salva).
  const decisaoReg = exId ? estado?.decisoes?.find((d) => d.exercicioId === exId) : undefined;
  const decisao = decisaoReg ? (decisaoReg.aceita ? 'aceita' : 'ignorada') : undefined;

  useEffect(() => {
    if (!estado || !item || !anteriores[item.exercicioId]) return;
    const chave = `${estado.sessaoId}:${estado.exIdx}:${estado.serie}:${item.exercicioId}`;
    if (preenchido.current === chave) return;
    preenchido.current = chave;
    const p = preenchimento(item, estado.serie, anteriores[item.exercicioId]!, estado.registradas);
    let cargaInicial = p.cargaKg;
    // Sugestão de subir/reduzir: aparece pré-preenchida (com o selo visível) até o usuário ignorar.
    if (sugestao && sugestao.tipo !== 'manter' && decisao !== 'ignorada') {
      const hoje = estado.registradas.filter((r) => r.exercicioId === item.exercicioId);
      cargaInicial = hoje.length ? hoje[hoje.length - 1]!.cargaKg : sugestao.cargaKg;
    }
    setCarga(String(cargaInicial));
    setReps(String(p.reps));
    cargaFalada.current = { chave, carga: cargaInicial };
  }, [estado, item, anteriores, sugestao, decisao]);

  // Voz guiada: o core decide o que falar a cada transição; aqui só se espera a carga do
  // exercício (pré-preenchimento) ficar pronta antes de anunciar a série.
  const ativa = vozAtiva(config);
  useEffect(() => {
    if (!estado) return;
    const antes = vozAnterior.current;
    const it = estado.itens[estado.exIdx];
    const esperandoCarga =
      estado.fase === 'exercicio' && it && !it.aquecimento && !anteriores[it.exercicioId];
    if (esperandoCarga) return;
    vozAnterior.current = estado;
    if (!ativa) return;
    const chave = `${estado.sessaoId}:${estado.exIdx}:${estado.serie}:${it?.exercicioId}`;
    const falas = falasDaTransicao(
      antes,
      estado,
      (id) => exercicio(id)?.nome ?? passoAquecimento(id)?.nome,
      () => (cargaFalada.current?.chave === chave ? cargaFalada.current.carga : null),
    );
    for (const f of falas) voz.falar(f);
  }, [estado, anteriores, ativa]);

  // Contagem "3, 2, 1" no fim do descanso.
  const restanteVoz = estado ? segundosRestantes(estado, agora) : 0;
  useEffect(() => {
    const antes = restanteAnterior.current;
    restanteAnterior.current = restanteVoz;
    if (!ativa || fase !== 'descanso') return;
    const n = contagemRegressiva(antes, restanteVoz);
    if (n) voz.falar(n);
  }, [restanteVoz, fase, ativa]);

  if (!estado || !item || estado.fase === 'fim') {
    return (
      <main className="tela tela--cheia centro" style={{ justifyContent: 'center' }}>
        <p className="muted" role="status">
          {estado?.fase === 'fim' ? 'Salvando treino…' : 'Carregando treino…'}
        </p>
      </main>
    );
  }

  const ex = exercicio(item.exercicioId);
  const passo = item.aquecimento ? passoAquecimento(item.exercicioId) : undefined;
  const dia = programaDaSessao(estado.programaId)?.dias[estado.dia];
  const forca = estado.itens.filter((i) => !i.aquecimento);
  const nAquec = estado.itens.length - forca.length;
  const posicao = item.aquecimento
    ? `Aquecimento ${estado.exIdx + 1} de ${nAquec}`
    : `Exercício ${estado.exIdx - nAquec + 1} de ${forca.length}`;
  const opcoes = item.aquecimento
    ? []
    : alternativasParaUsuario(item.exercicioId, exercicios, config.equipamentos, config.nivel);
  const crono = segundosCronometro(estado, agora);
  const feitas = estado.registradas.length;
  const total = totalSeries(estado);
  const historico = anteriores[item.exercicioId] ?? [];

  function concluir() {
    som.destravar(); // gesto do usuário libera o áudio (iOS)
    if (config.vibracao) vibracao.vibrar([30]);
    setAviso('Série concluída. Respira.');
    despachar({
      tipo: 'CONCLUIR_SERIE',
      reps: Number(reps.replace(',', '.')) || 0,
      cargaKg: Number(carga.replace(',', '.')) || 0,
      agora: Date.now(),
    });
  }

  const restante = segundosRestantes(estado, agora);
  const fracao =
    estado.descansoFim && estado.descansoTotalSeg > 0
      ? Math.min(1, Math.max(0, (estado.descansoFim - agora) / (estado.descansoTotalSeg * 1000)))
      : 0;

  return (
    <main className="tela tela--cheia">
      <header className="pilha" style={{ gap: 'var(--sp-2)' }}>
        <div className="topo-player">
          <button
            className="btn btn--icone"
            aria-label="Sair do treino"
            onClick={() => setSair(true)}
          >
            <IconeFechar />
          </button>
          <div className="cresce">
            <p className="rotulo">
              {dia?.titulo} · {posicao}
            </p>
            <div
              className="barra"
              role="progressbar"
              aria-label="Séries concluídas"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={feitas}
            >
              <span style={{ width: `${(feitas / total) * 100}%` }} />
            </div>
          </div>
          <span className="num muted" aria-hidden="true">
            {feitas}/{total}
          </span>
        </div>
      </header>

      <p className="sr-only" role="status" aria-live="polite">
        {aviso}
      </p>

      {estado.fase === 'descanso' ? (
        <section
          className="pilha centro cresce"
          style={{ justifyContent: 'center', gap: 'var(--sp-6)' }}
        >
          <div className="pilha centro" style={{ gap: 'var(--sp-1)' }}>
            <h1 className="descanso-titulo">Descanso</h1>
            <p className="muted">Série concluída. Respira.</p>
          </div>
          <div className="anel" role="timer" aria-label={`Descanso: ${mmss(restante)} restantes`}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle className="anel__fundo" cx="50" cy="50" r={RAIO} strokeWidth="6" />
              <circle
                className="anel__progresso"
                cx="50"
                cy="50"
                r={RAIO}
                strokeWidth="6"
                strokeDasharray={CIRC}
                strokeDashoffset={CIRC * (1 - fracao)}
              />
            </svg>
            <div className="anel__centro">
              <span className="num anel__tempo" aria-hidden="true">
                {mmss(restante)}
              </span>
            </div>
          </div>
          <div className="linha" style={{ width: '100%' }}>
            <button
              className="btn cresce"
              onClick={() => despachar({ tipo: 'ADICIONAR_TEMPO', seg: 15 })}
            >
              +15s
            </button>
            <button
              className="btn btn--secundario cresce"
              onClick={() => despachar({ tipo: 'PULAR_DESCANSO' })}
            >
              Pular
            </button>
          </div>
          <div className="pilha" style={{ width: '100%', gap: 'var(--sp-2)' }}>
            <p className="muted pequeno">
              Próximo: <strong style={{ color: 'var(--color-text)' }}>{ex?.nome}</strong> · série{' '}
              {estado.serie} de {item.series}
            </p>
            {ex && temAnimacao(ex.id) && (
              <FiguraExercicio exercicioId={ex.id} grupo={ex.grupo} largura={220} />
            )}
          </div>
        </section>
      ) : item.aquecimento ? (
        <section
          className="pilha centro cresce"
          style={{ justifyContent: 'center', gap: 'var(--sp-4)' }}
        >
          <Bigorna expressao="animado" tamanho={110} />
          <div className="pilha centro" style={{ gap: 'var(--sp-1)' }}>
            <p className="rotulo">Aquecimento</p>
            <h1 style={{ fontSize: 'var(--fs-xl)' }}>{passo?.nome}</h1>
            <p className="muted">{passo?.instrucao}</p>
          </div>
          <p
            className="num"
            role="timer"
            aria-label={`Aquecimento: ${mmss(crono)} restantes`}
            style={{ fontSize: 'var(--fs-display)', lineHeight: 1 }}
          >
            {mmss(crono)}
          </p>
          {!estado.itens[estado.exIdx + 1]?.aquecimento && (
            <p className="pequeno" data-guia-aquecimento>
              Último passo do aquecimento. Antes das séries, reveja os{' '}
              <Link to="/guia">sinais para parar no guia de segurança</Link>.
            </p>
          )}
          <div className="rodape-fixo pilha" style={{ width: '100%' }}>
            {!estado.cronometroFim ? (
              <button
                className="btn btn--principal"
                onClick={() => {
                  som.destravar();
                  despachar({ tipo: 'INICIAR_CRONOMETRO', agora: Date.now() });
                }}
              >
                Iniciar aquecimento
              </button>
            ) : (
              <button
                className="btn btn--principal"
                onClick={() =>
                  despachar({ tipo: 'CONCLUIR_SERIE', reps: 0, cargaKg: 0, agora: Date.now() })
                }
              >
                Concluir agora
              </button>
            )}
            <button
              className="btn btn--fantasma"
              onClick={() => despachar({ tipo: 'PULAR_EXERCICIO', agora: Date.now() })}
            >
              Pular aquecimento
            </button>
          </div>
        </section>
      ) : (
        <section className="pilha cresce" style={{ gap: 'var(--sp-4)' }}>
          {ex && temAnimacao(ex.id) && (
            <FiguraExercicio
              exercicioId={ex.id}
              grupo={ex.grupo}
              largura={sugestao && decisao === undefined ? 200 : 300}
            />
          )}
          <div className="item-ex">
            {!(ex && temAnimacao(ex.id)) && (
              <div className="item-ex__fig">
                <IlustracaoGrupo grupo={ex?.grupo ?? 'peito'} tamanho={64} />
              </div>
            )}
            <div className="pilha cresce" style={{ gap: 'var(--sp-1)' }}>
              <span className="rotulo">{ex?.equipamento}</span>
              <h1 style={{ fontSize: 'var(--fs-xl)' }}>{ex?.nome}</h1>
            </div>
            <button
              type="button"
              className="btn btn--compacto"
              aria-label="Trocar exercício"
              onClick={() => setTrocar(true)}
            >
              Trocar
            </button>
          </div>

          <div className="card linha entre">
            <div>
              <p className="rotulo">Série</p>
              <p className="num" style={{ fontSize: 'var(--fs-xxl)', lineHeight: 1 }}>
                {estado.serie}
                <span className="muted" style={{ fontSize: 'var(--fs-lg)' }}>
                  /{item.series}
                </span>
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <p className="rotulo">Alvo</p>
              <p className="num" style={{ fontSize: 'var(--fs-xl)', lineHeight: 1.1 }}>
                {formatarReps(item)} reps
              </p>
              <p className="muted xs">
                descanso {Math.max(0, item.descansoSeg + estado.ajusteDescanso)}s
              </p>
            </div>
          </div>

          {sugestao && (
            <section
              className={`card pilha sugestao sugestao--${sugestao.tipo}`}
              aria-labelledby="t-sugestao"
              data-sugestao={sugestao.tipo}
            >
              <div className="linha entre">
                <span className="selo-sugestao" id="t-sugestao">
                  {sugestao.tipo === 'subir'
                    ? 'Subir carga'
                    : sugestao.tipo === 'reduzir'
                      ? 'Reduzir carga'
                      : 'Manter'}
                </span>
                <span className="num">
                  {sugestao.tipo === 'manter'
                    ? kg(sugestao.cargaKg)
                    : `${numero(sugestao.cargaAnteriorKg)} → ${kg(sugestao.cargaKg)}`}
                </span>
              </div>
              <p className="muted pequeno">{sugestao.motivo}</p>
              {decisao === undefined ? (
                <div className="linha">
                  <button
                    type="button"
                    className="btn btn--compacto btn--principal cresce"
                    onClick={() => {
                      despachar({
                        tipo: 'DECIDIR_SUGESTAO',
                        decisao: {
                          exercicioId: item.exercicioId,
                          tipo: sugestao.tipo,
                          aceita: true,
                        },
                      });
                      if (sugestao.tipo !== 'manter') setCarga(String(sugestao.cargaKg));
                      setAviso(`Sugestão aceita: ${kg(sugestao.cargaKg)}.`);
                    }}
                  >
                    {sugestao.tipo === 'manter' ? 'Ok' : 'Aceitar'}
                  </button>
                  {sugestao.tipo !== 'manter' && (
                    <button
                      type="button"
                      className="btn btn--compacto cresce"
                      onClick={() => {
                        despachar({
                          tipo: 'DECIDIR_SUGESTAO',
                          decisao: {
                            exercicioId: item.exercicioId,
                            tipo: sugestao.tipo,
                            aceita: false,
                          },
                        });
                        setCarga(String(sugestao.cargaAnteriorKg));
                        setAviso(
                          `Sugestão ignorada: carga de volta para ${kg(sugestao.cargaAnteriorKg)}.`,
                        );
                      }}
                    >
                      Ignorar ({numero(sugestao.cargaAnteriorKg)} kg)
                    </button>
                  )}
                </div>
              ) : (
                <p className="pequeno" role="status">
                  {decisao === 'aceita' ? 'Sugestão aceita.' : 'Sugestão ignorada: carga anterior.'}
                </p>
              )}
            </section>
          )}

          <div className="campos">
            <Stepper
              id="carga"
              rotulo="Carga (kg)"
              valor={carga}
              passo={2.5}
              decimal
              onMudar={setCarga}
            />
            <Stepper id="reps" rotulo="Reps" valor={reps} passo={1} onMudar={setReps} />
          </div>

          <p className="muted pequeno">
            {historico.length > 0
              ? `Última vez: ${[...historico]
                  .sort((a, b) => a.numero - b.numero)
                  .map((s) => `${numero(s.cargaKg)}×${s.reps}`)
                  .join(' · ')} (kg×reps)`
              : 'Primeira vez neste exercício. Comece leve e priorize a técnica.'}
          </p>

          {ex && (
            <details className="card">
              <summary>Como fazer</summary>
              <ol>
                {textosDe(ex.id).instrucoes.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ol>
              <p className="dica">{textosDe(ex.id).dica}</p>
            </details>
          )}

          <div className="rodape-fixo pilha">
            <button className="btn btn--principal" onClick={concluir}>
              Concluir série
            </button>
            <button
              className="btn btn--fantasma"
              onClick={() => despachar({ tipo: 'PULAR_EXERCICIO', agora: Date.now() })}
            >
              Pular exercício
            </button>
          </div>
        </section>
      )}

      <Dialogo
        aberto={trocar}
        titulo="Trocar exercício"
        onFechar={() => setTrocar(false)}
        acoes={
          <>
            {opcoes.map((o) => (
              <button
                key={o.id}
                className="btn btn--largo"
                style={{
                  justifyContent: 'space-between',
                  textTransform: 'none',
                  fontFamily: 'var(--font-body)',
                  textAlign: 'left',
                }}
                onClick={() => {
                  despachar({ tipo: 'TROCAR_EXERCICIO', exercicioId: o.id });
                  setTrocar(false);
                  setAviso(`Trocado por ${o.nome}.`);
                }}
              >
                <span>{o.nome}</span>
                <span className="muted xs">{o.equipamento}</span>
              </button>
            ))}
            <button className="btn btn--fantasma" onClick={() => setTrocar(false)}>
              Cancelar
            </button>
          </>
        }
      >
        <p className="muted">
          {opcoes.length
            ? 'Aparelho ocupado? Escolha outro exercício do mesmo grupo com o seu equipamento. Séries e descanso continuam os mesmos, e a carga fica registrada no exercício que você fizer.'
            : 'Nenhuma alternativa do mesmo grupo com o equipamento marcado no Perfil.'}
        </p>
      </Dialogo>

      <Dialogo
        aberto={sair}
        titulo="Pausar o treino?"
        onFechar={() => setSair(false)}
        acoes={
          <>
            <button className="btn btn--principal" onClick={() => nav('/')}>
              Continuar depois
            </button>
            <button
              className="btn"
              disabled={feitas === 0}
              onClick={() => {
                setSair(false);
                despachar({ tipo: 'FINALIZAR', agora: Date.now() });
              }}
            >
              Finalizar agora
            </button>
            <button
              className="btn btn--perigo"
              onClick={async () => {
                finalizando.current = true;
                await repo.limparSessaoAtiva();
                await recarregar();
                nav('/', { replace: true });
              }}
            >
              Descartar treino
            </button>
            <button className="btn btn--fantasma" onClick={() => setSair(false)}>
              Voltar ao treino
            </button>
          </>
        }
      >
        <p className="muted">
          {feitas} de {total} séries feitas
          {feitas > 0
            ? ` · ${kg(estado.registradas.reduce((a, s) => a + s.reps * s.cargaKg, 0))}`
            : ''}
          . Seu progresso fica salvo neste aparelho.
        </p>
      </Dialogo>
    </main>
  );
}
