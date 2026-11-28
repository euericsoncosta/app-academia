import { useEffect, useId, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  agruparPorGrupo,
  alternarFiltro,
  alternativasParaUsuario,
  disponivel,
  evolucaoExercicio,
  FILTRO_INICIAL,
  filtrarExercicios,
  tipoDivisao,
  type FiltroBiblioteca,
  type FiltroEquipamento,
  type Nivel,
  type SerieRegistrada,
} from '../../core';
import { exercicio, exercicios, faixasPorNivel, minimoRepsDe } from '../../data';
import { repo } from '../../storage';
import { textosDe } from '../../data/textos';
import { useApp } from '../contexto';
import { FiguraExercicio } from '../animacao/FiguraExercicio';
import { GraficoLinha, type Ponto } from '../components/Graficos';
import { Interruptor } from '../components/Interruptor';
import { IconeBusca, IconeVoltar } from '../svg/Icones';
import { NOME_FILTRO_EQUIP, NOME_GRUPO, NOME_MUSCULO, NOME_NIVEL } from '../rotulos';

const FILTROS_EQUIP: FiltroEquipamento[] = [
  'maquinas',
  'polia',
  'halteres',
  'barra',
  'barraFixa',
  'corporal',
];
const NIVEIS: Nivel[] = ['iniciante', 'intermediario', 'avancado'];

// Os filtros sobrevivem à ida ao detalhe e à volta (só na memória, enquanto o app está aberto).
const memoria = { filtro: FILTRO_INICIAL };
/** Chamada só em handlers de evento. */
function guardarFiltro(f: FiltroBiblioteca) {
  memoria.filtro = f;
}

export function Exercicios() {
  const { config } = useApp();
  const [filtro, setFiltroLocal] = useState<FiltroBiblioteca>(memoria.filtro);
  const setFiltro = (f: Partial<FiltroBiblioteca>) => {
    const novo = { ...filtro, ...f };
    guardarFiltro(novo);
    setFiltroLocal(novo);
  };
  const lista = filtrarExercicios(exercicios, filtro, config.equipamentos);
  const grupos = agruparPorGrupo(lista);
  const idBusca = useId();
  const temFiltro =
    filtro.busca.trim() !== '' || filtro.equipamentos.length > 0 || filtro.niveis.length > 0;

  return (
    <main className="tela">
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">Biblioteca</p>
        <h1>Exercícios</h1>
      </header>

      <section className="pilha" aria-label="Busca e filtros">
        <div className="busca">
          <label htmlFor={idBusca} className="sr-only">
            Buscar exercício pelo nome
          </label>
          <IconeBusca />
          <input
            id={idBusca}
            type="search"
            className="busca__campo"
            placeholder="Buscar pelo nome"
            autoComplete="off"
            value={filtro.busca}
            onChange={(e) => setFiltro({ busca: e.target.value })}
          />
        </div>

        <Interruptor
          rotulo="Só o que tenho"
          descricao="Mostra só exercícios possíveis com o equipamento marcado no Perfil."
          ligado={filtro.soOQueTenho}
          onMudar={(v) => setFiltro({ soOQueTenho: v })}
        />

        <div className="pilha" style={{ gap: 'var(--sp-2)' }}>
          <h2 className="rotulo" id="f-equip">
            Equipamento
          </h2>
          <div className="chips" role="group" aria-labelledby="f-equip">
            {FILTROS_EQUIP.map((f) => (
              <button
                key={f}
                type="button"
                className="chip"
                aria-pressed={filtro.equipamentos.includes(f)}
                onClick={() => setFiltro({ equipamentos: alternarFiltro(filtro.equipamentos, f) })}
              >
                {NOME_FILTRO_EQUIP[f]}
              </button>
            ))}
          </div>
        </div>

        <div className="pilha" style={{ gap: 'var(--sp-2)' }}>
          <h2 className="rotulo" id="f-nivel">
            Nível
          </h2>
          <div className="chips" role="group" aria-labelledby="f-nivel">
            {NIVEIS.map((n) => (
              <button
                key={n}
                type="button"
                className="chip"
                aria-pressed={filtro.niveis.includes(n)}
                onClick={() => setFiltro({ niveis: alternarFiltro(filtro.niveis, n) })}
              >
                {NOME_NIVEL[n]}
              </button>
            ))}
          </div>
        </div>

        <div className="linha entre">
          <p className="muted pequeno" role="status" aria-live="polite" data-total={lista.length}>
            {lista.length === 1 ? '1 exercício' : `${lista.length} exercícios`}
          </p>
          {temFiltro && (
            <button
              type="button"
              className="btn btn--fantasma btn--compacto"
              onClick={() => setFiltro({ busca: '', equipamentos: [], niveis: [] })}
            >
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      {grupos.length === 0 ? (
        <section className="card pilha">
          <p>Nenhum exercício com esses filtros.</p>
          {filtro.soOQueTenho && (
            <p className="muted pequeno">
              O filtro "Só o que tenho" está ligado. Desligue-o para ver o catálogo inteiro.
            </p>
          )}
        </section>
      ) : (
        grupos.map((g) => (
          <section key={g.grupo} className="pilha" aria-labelledby={`g-${g.grupo}`}>
            <h2 id={`g-${g.grupo}`} className="linha entre">
              <span>{NOME_GRUPO[g.grupo]}</span>
              <span className="muted pequeno num" aria-label={`${g.exercicios.length} exercícios`}>
                {g.exercicios.length}
              </span>
            </h2>
            <ul className="lista">
              {g.exercicios.map((ex) => (
                <li key={ex.id}>
                  <Link
                    to={`/exercicios/${ex.id}`}
                    className="card card--link pilha"
                    style={{ gap: 2 }}
                    data-exercicio={ex.id}
                  >
                    <span style={{ fontWeight: 600 }}>{ex.nome}</span>
                    <span className="muted pequeno">
                      {ex.equipamento} · {NOME_NIVEL[ex.nivel]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}

const diaMes = (ts: number) =>
  new Date(ts).toLocaleDateString('pt-BR', { day: 'numeric', month: 'numeric' });
const fmtKg = (v: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 }).format(v);

export function ExercicioDetalhe() {
  const { id = '' } = useParams();
  const { config, sessoes } = useApp();
  const ex = exercicio(id);
  const [series, setSeries] = useState<SerieRegistrada[] | null>(null);
  useEffect(() => {
    let vivo = true;
    void repo.listarSeries().then((s) => {
      if (vivo) setSeries(s.filter((x) => x.exercicioId === id));
    });
    return () => {
      vivo = false;
    };
  }, [id]);
  // "Explorador": conta cada exercício diferente aberto na biblioteca.
  const { registrarAcao } = useApp();
  const jaVisto = config.exerciciosVistos.includes(id);
  useEffect(() => {
    if (ex && !jaVisto)
      void registrarAcao((c) =>
        c.exerciciosVistos.includes(id) ? {} : { exerciciosVistos: [...c.exerciciosVistos, id] },
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao abrir um exercício novo
  }, [id, jaVisto, !!ex]);

  // Ao trocar de exercício pela lista de alternativas, volta ao topo.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const pontos = useMemo(
    () =>
      series && ex ? evolucaoExercicio(ex.id, sessoes, series, minimoRepsDe(ex.id, config)) : [],
    [series, ex, sessoes, config],
  );

  if (!ex) {
    return (
      <main className="tela">
        <p>Exercício não encontrado.</p>
        <Link to="/exercicios" className="btn">
          Voltar para a biblioteca
        </Link>
      </main>
    );
  }

  const alternativas = alternativasParaUsuario(
    ex.id,
    exercicios,
    config.equipamentos,
    config.nivel,
  );
  const faixas = faixasPorNivel(ex.id, tipoDivisao(config.metaSemanal));
  const tenho = disponivel(ex, config.equipamentos);
  const carga: Ponto[] = pontos.map((p) => ({
    rotulo: diaMes(p.inicio),
    valor: p.cargaTrabalho,
  }));
  const ultima = pontos[pontos.length - 1];

  return (
    <main className="tela">
      <header className="pilha" style={{ gap: 'var(--sp-2)' }}>
        <Link to="/exercicios" className="btn btn--fantasma btn--compacto voltar">
          <IconeVoltar tamanho={20} /> Exercícios
        </Link>
        <h1>{ex.nome}</h1>
        <p className="muted pequeno">
          {NOME_GRUPO[ex.grupo]} · {ex.equipamento} · {NOME_NIVEL[ex.nivel]}
        </p>
        {!tenho && (
          <p className="aviso">O equipamento deste exercício não está marcado no seu Perfil.</p>
        )}
      </header>

      <div className="detalhe-ex__fig">
        <FiguraExercicio
          exercicioId={ex.id}
          grupo={ex.grupo}
          largura={300}
          tamanhoIlustracao={96}
        />
      </div>

      <section className="card pilha" aria-labelledby="d-musc">
        <h2 id="d-musc" className="h3">
          Músculos trabalhados
        </h2>
        <p>
          <strong>Principais:</strong> {ex.musculos.map((m) => NOME_MUSCULO[m]).join(', ')}.
        </p>
        {ex.auxiliares.length > 0 && (
          <p className="muted">
            <strong>Ajudam:</strong> {ex.auxiliares.map((m) => NOME_MUSCULO[m]).join(', ')}.
          </p>
        )}
      </section>

      <section className="card pilha" aria-labelledby="d-exec">
        <h2 id="d-exec" className="h3">
          Execução
        </h2>
        <ol className="texto-lista">
          {textosDe(ex.id).instrucoes.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ol>
        <p className="muted pequeno">{textosDe(ex.id).dica}</p>
      </section>

      <section className="card pilha" aria-labelledby="d-resp">
        <h2 id="d-resp" className="h3">
          Respiração
        </h2>
        <p>{textosDe(ex.id).respiracao} Não prenda a respiração.</p>
      </section>

      <section className="card pilha" aria-labelledby="d-erros">
        <h2 id="d-erros" className="h3">
          Erros comuns
        </h2>
        <ul className="texto-lista">
          {textosDe(ex.id).erros.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </section>

      <section className="card pilha" aria-labelledby="d-faixa">
        <h2 id="d-faixa" className="h3">
          Repetições sugeridas
        </h2>
        <table className="tabela">
          <caption className="sr-only">Faixa de repetições sugerida por nível</caption>
          <thead>
            <tr>
              <th scope="col">Nível</th>
              <th scope="col">Repetições</th>
            </tr>
          </thead>
          <tbody>
            {faixas.map((f) => (
              <tr key={f.nivel} aria-current={f.nivel === config.nivel ? 'true' : undefined}>
                <td>
                  {NOME_NIVEL[f.nivel]}
                  {f.nivel === config.nivel && <span className="selo selo--neutro">Você</span>}
                </td>
                <td className="num">
                  {f.faixa ? `${f.faixa[0]}–${f.faixa[1]}` : '—'}
                  {f.origem === 'grupo' && ' *'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {faixas.some((f) => f.origem === 'grupo') && (
          <p className="muted xs">
            * O exercício não está nas divisões desse nível; a faixa é a usada para{' '}
            {NOME_GRUPO[ex.grupo].toLowerCase()} nesse nível.
          </p>
        )}
      </section>

      <section className="card pilha" aria-labelledby="d-alt">
        <h2 id="d-alt" className="h3">
          Alternativas
        </h2>
        {alternativas.length === 0 ? (
          <p className="muted">Nenhuma alternativa com o seu equipamento.</p>
        ) : (
          <>
            <p className="muted pequeno">
              Mesmo grupo muscular, com o equipamento marcado no Perfil. São as mesmas opções do
              botão Trocar no treino.
            </p>
            <ul className="lista" data-alternativas>
              {alternativas.map((a) => (
                <li key={a.id}>
                  <Link
                    to={`/exercicios/${a.id}`}
                    className="card card--link pilha"
                    style={{ gap: 2 }}
                  >
                    <span style={{ fontWeight: 600 }}>{a.nome}</span>
                    <span className="muted pequeno">
                      {a.equipamento} · {NOME_NIVEL[a.nivel]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {pontos.length > 0 && (
        <section className="card pilha" aria-labelledby="d-hist" data-historico-ex>
          <h2 id="d-hist" className="h3">
            Sua carga
          </h2>
          {carga.filter((p) => p.valor !== null).length >= 2 ? (
            <GraficoLinha
              pontos={carga}
              resumo={`${ex.nome}: carga de trabalho em ${pontos.length} sessões; a última foi ${
                ultima?.cargaTrabalho === null
                  ? 'sem série no mínimo da faixa'
                  : `${fmtKg(ultima?.cargaTrabalho ?? 0)} kg`
              }.`}
            />
          ) : (
            <p>
              {pontos.length === 1 ? '1 sessão registrada' : `${pontos.length} sessões registradas`}
              {ultima?.cargaTrabalho != null &&
                `, última carga de trabalho ${fmtKg(ultima.cargaTrabalho)} kg`}
              .
            </p>
          )}
          <Link to={`/historico?ex=${ex.id}`} className="btn btn--secundario">
            Ver evolução no Progresso
          </Link>
        </section>
      )}

      <p className="pequeno">
        <Link to="/guia">Guia de segurança</Link>: aquecimento, respiração e sinais para parar.
      </p>
    </main>
  );
}
