import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  aquecimentoAtivo,
  EQUIPAMENTOS,
  avisoMetaAlta,
  divisaoEfetiva,
  equipamentoValido,
  mudarTreino,
  novaVariacao,
  validarBackup,
  type Backup,
  type CategoriaCarga,
  type Equipamento,
  type Nivel,
} from '../../core';
import { nomeDivisao } from '../../data';
import { EscolhaDivisao } from '../components/EscolhaDivisao';
import { ResumoTreino } from '../components/ResumoTreino';
import { repo } from '../../storage';
import { vibracao } from '../../platform';
import { SecaoVoz } from '../components/SecaoVoz';
import { CONQUISTAS } from '../../core';
import { useApp } from '../contexto';
import { Interruptor } from '../components/Interruptor';
import { Dialogo } from '../components/Dialogo';
import { exportarBackup } from '../exportarBackup';

const NIVEIS: { id: Nivel; nome: string }[] = [
  { id: 'iniciante', nome: 'Iniciante' },
  { id: 'intermediario', nome: 'Intermediário' },
  { id: 'avancado', nome: 'Avançado' },
];
const AJUSTES = [-30, -15, 0, 15, 30];
const NOME_EQUIP: Record<Equipamento, [string, string]> = {
  maquinas: ['Máquinas', 'Aparelhos guiados (supino, leg press, cadeiras)'],
  polia: ['Polia', 'Cabos: puxada, remada baixa, tríceps e rosca'],
  halteres: ['Halteres', 'Pesos livres de mão'],
  barra: ['Barra livre', 'Barra com anilhas e suporte'],
  barraFixa: ['Barra fixa', 'Para puxar o peso do corpo'],
};
const INCREMENTO_OPCOES: { cat: CategoriaCarga; rotulo: string; opcoes: number[] }[] = [
  { cat: 'maquina', rotulo: 'Máquinas e polia', opcoes: [2.5, 5, 10] },
  { cat: 'barra', rotulo: 'Barra livre (total)', opcoes: [2, 2.5, 5] },
  { cat: 'halteres', rotulo: 'Halteres (por halter)', opcoes: [1, 2, 2.5] },
];

export function Perfil() {
  const { config, salvarConfig, recarregar, sessoes } = useApp();
  const nav = useNavigate();
  const arquivo = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [pendente, setPendente] = useState<Backup | null>(null);
  const [apagar, setApagar] = useState(false);
  const [variar, setVariar] = useState(false);
  const [msgDivisao, setMsgDivisao] = useState('');
  const [ultimaMudanca, setUltimaMudanca] = useState<'nivel' | 'equip' | null>(null);

  async function exportar() {
    const n = await exportarBackup();
    await salvarConfig({ ultimoBackup: Date.now() });
    setMsg(`Backup exportado: ${n} treinos.`);
  }

  async function lerArquivo(f: File | undefined) {
    if (!f) return;
    try {
      const r = validarBackup(JSON.parse(await f.text()));
      if (!r.ok) setMsg(r.erro);
      else setPendente(r.backup);
    } catch {
      setMsg('Não consegui ler esse arquivo. Ele é um JSON válido?');
    } finally {
      if (arquivo.current) arquivo.current.value = '';
    }
  }

  async function confirmarImportar() {
    if (!pendente) return;
    await repo.importar(pendente);
    await recarregar();
    setMsg(`Backup restaurado: ${pendente.sessoes.length} treinos.`);
    setPendente(null);
  }

  async function confirmarApagar() {
    await repo.apagarTudo();
    await recarregar();
    setApagar(false);
    nav('/onboarding', { replace: true });
  }

  return (
    <main className="tela">
      <h1>Perfil</h1>

      <section className="card pilha" aria-labelledby="t-nivel">
        <h2 className="h3" id="t-nivel">
          Nível
        </h2>
        <div className="chips" role="radiogroup" aria-labelledby="t-nivel">
          {NIVEIS.map((n) => (
            <button
              key={n.id}
              type="button"
              role="radio"
              aria-checked={config.nivel === n.id}
              className="chip"
              onClick={() => {
                setUltimaMudanca('nivel');
                void salvarConfig(mudarTreino(config, { nivel: n.id }, Date.now()));
              }}
            >
              {n.nome}
            </button>
          ))}
        </div>
        <ResumoTreino anunciar={ultimaMudanca === 'nivel'} />
      </section>

      <section className="card pilha" aria-labelledby="t-meta">
        <h2 className="h3" id="t-meta">
          Meta semanal
        </h2>
        <div className="chips" role="radiogroup" aria-labelledby="t-meta">
          {[2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={config.metaSemanal === n}
              aria-label={`${n} dias`}
              className="chip num"
              onClick={() => salvarConfig(mudarTreino(config, { metaSemanal: n }, Date.now()))}
            >
              {n}
            </button>
          ))}
        </div>
        {avisoMetaAlta(config.nivel, config.metaSemanal) && (
          <p className="aviso-discreto" role="note" data-aviso-meta-alta>
            {avisoMetaAlta(config.nivel, config.metaSemanal)}
          </p>
        )}
      </section>

      <section className="card pilha" aria-labelledby="t-divisao">
        <h2 className="h3" id="t-divisao">
          Sua divisão
        </h2>
        <p className="muted pequeno">
          Opções para {config.metaSemanal} dias por semana. Mudar de divisão não apaga o histórico:
          a rotação recomeça no primeiro treino da nova divisão.
        </p>
        <EscolhaDivisao
          meta={config.metaSemanal}
          nivel={config.nivel}
          valor={divisaoEfetiva(config)}
          rotuloId="t-divisao"
          onEscolher={(t) => {
            if (t === divisaoEfetiva(config)) return;
            void salvarConfig(mudarTreino(config, { divisao: t }, Date.now()), {
              depoisDeGravar: true,
            });
            setMsgDivisao(
              `Divisão alterada: ${nomeDivisao(t, config.metaSemanal)}. A rotação recomeça no 1º treino.`,
            );
          }}
        />
        <p className="muted xs" role="status" aria-live="polite">
          {msgDivisao}
        </p>
        <div className="pilha" style={{ gap: 'var(--sp-1)' }} data-variacao={config.variacao}>
          <span style={{ fontWeight: 600 }}>
            Variação dos exercícios:{' '}
            {config.variacao === 0 ? 'original' : `${config.variacao + 1}ª`}
          </span>
          <span className="muted pequeno">
            Os exercícios principais ficam; os acessórios trocam por outros do mesmo grupo e do
            mesmo movimento. O app oferece uma nova variação a cada 6 semanas.
          </span>
          <button type="button" className="btn" onClick={() => setVariar(true)}>
            Nova variação
          </button>
        </div>
      </section>

      <section className="card pilha" aria-labelledby="t-equip">
        <h2 className="h3" id="t-equip">
          Equipamento disponível
        </h2>
        <p className="muted pequeno">
          Os treinos e a troca de exercício usam só o que estiver marcado. Exercícios com o peso do
          corpo estão sempre disponíveis.
        </p>
        {EQUIPAMENTOS.map((e) => (
          <Interruptor
            key={e}
            rotulo={NOME_EQUIP[e][0]}
            descricao={NOME_EQUIP[e][1]}
            ligado={config.equipamentos[e]}
            onMudar={(v) => {
              const novo = { ...config.equipamentos, [e]: v };
              if (!equipamentoValido(novo)) {
                setMsg('Deixe marcado pelo menos máquinas, halteres ou barra livre.');
                return;
              }
              setUltimaMudanca('equip');
              void salvarConfig({ equipamentos: novo });
            }}
          />
        ))}
        <ResumoTreino anunciar={ultimaMudanca === 'equip'} />
      </section>

      <section className="card pilha" aria-labelledby="t-aquec">
        <h2 className="h3" id="t-aquec">
          Aquecimento
        </h2>
        <Interruptor
          rotulo="Incluir aquecimento"
          descricao={
            config.aquecimento === null
              ? `Automático: ${aquecimentoAtivo(config) ? 'ligado' : 'desligado'} para o seu nível. Cerca de 6 minutos de cardio leve e mobilidade.`
              : 'Cerca de 6 minutos de cardio leve e mobilidade antes do primeiro exercício'
          }
          ligado={aquecimentoAtivo(config)}
          onMudar={(v) => salvarConfig({ aquecimento: v })}
        />
        {config.aquecimento !== null && (
          <button
            type="button"
            className="btn btn--fantasma"
            onClick={() => salvarConfig({ aquecimento: null })}
          >
            Usar o padrão do nível
          </button>
        )}
      </section>

      <section className="card pilha" aria-labelledby="t-incr">
        <h2 className="h3" id="t-incr">
          Aumento de carga sugerido
        </h2>
        <p className="muted pequeno">
          Quando você completar todas as séries no topo da faixa em 2 treinos seguidos, o FORJA
          sugere subir este tanto.
        </p>
        {INCREMENTO_OPCOES.map(({ cat, rotulo, opcoes }) => (
          <div key={cat} className="pilha" style={{ gap: 'var(--sp-2)' }}>
            <span id={`incr-${cat}`} style={{ fontWeight: 600 }}>
              {rotulo}
            </span>
            <div className="chips" role="radiogroup" aria-labelledby={`incr-${cat}`}>
              {opcoes.map((kgOp) => (
                <button
                  key={kgOp}
                  type="button"
                  role="radio"
                  aria-checked={config.incrementos[cat] === kgOp}
                  className="chip num"
                  onClick={() =>
                    salvarConfig({ incrementos: { ...config.incrementos, [cat]: kgOp } })
                  }
                >
                  +{String(kgOp).replace('.', ',')} kg
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      <section className="card pilha" aria-labelledby="t-alertas">
        <h2 className="h3" id="t-alertas">
          Alertas e voz
        </h2>
        <Interruptor
          rotulo="Som"
          descricao="Bipe no fim do descanso"
          ligado={config.som}
          onMudar={(v) => salvarConfig({ som: v })}
        />
        <Interruptor
          rotulo="Vibração"
          descricao={
            vibracao.disponivel()
              ? 'Vibra no fim do descanso'
              : 'Indisponível neste aparelho (ex.: iPhone)'
          }
          ligado={config.vibracao}
          onMudar={(v) => salvarConfig({ vibracao: v })}
        />
        <SecaoVoz />
        <div className="pilha" style={{ gap: 'var(--sp-2)' }}>
          <span id="t-ajuste" style={{ fontWeight: 600 }}>
            Ajuste do descanso
          </span>
          <div className="chips" role="radiogroup" aria-labelledby="t-ajuste">
            {AJUSTES.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={config.ajusteDescanso === a}
                className="chip num"
                onClick={() => salvarConfig({ ajusteDescanso: a })}
              >
                {a > 0 ? `+${a}s` : `${a}s`}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="card pilha" aria-labelledby="t-conquistas">
        <h2 className="h3" id="t-conquistas">
          Conquistas
        </h2>
        <p className="muted pequeno">
          {Object.keys(config.conquistas).length} de {CONQUISTAS.length} obtidas.
        </p>
        <Link to="/conquistas" className="btn btn--largo">
          Ver conquistas
        </Link>
      </section>

      <section className="card pilha" aria-labelledby="t-seguranca">
        <h2 className="h3" id="t-seguranca">
          Segurança
        </h2>
        <p className="muted pequeno">
          Aquecimento, respiração, descanso, como progredir e sinais para parar.
        </p>
        <Link to="/guia" className="btn btn--largo">
          Guia de segurança
        </Link>
      </section>

      <section className="card pilha" aria-labelledby="t-dados">
        <h2 className="h3" id="t-dados">
          Seus dados
        </h2>
        <p className="muted pequeno">
          Tudo fica só neste aparelho ({sessoes.length} treinos salvos).{' '}
          {config.ultimoBackup
            ? `Último backup: ${new Date(config.ultimoBackup).toLocaleDateString('pt-BR')}.`
            : 'Nenhum backup exportado ainda.'}
        </p>
        <button className="btn btn--largo" onClick={exportar}>
          Exportar backup
        </button>
        <button className="btn btn--largo" onClick={() => arquivo.current?.click()}>
          Importar backup
        </button>
        <input
          ref={arquivo}
          type="file"
          accept="application/json,.json"
          hidden
          aria-label="Arquivo de backup"
          onChange={(e) => lerArquivo(e.target.files?.[0])}
        />
        <button className="btn btn--perigo btn--largo" onClick={() => setApagar(true)}>
          Apagar todos os dados
        </button>
      </section>

      <p className="muted xs centro" style={{ textAlign: 'center' }}>
        FORJA{' '}
        <span data-testid="versao">
          v{__APP_VERSION__} ({__APP_COMMIT__})
        </span>{' '}
        · Não substitui avaliação profissional.
      </p>

      {msg && (
        <p className="toast" role="status" onAnimationEnd={() => setMsg('')}>
          {msg}
        </p>
      )}

      <Dialogo
        aberto={variar}
        titulo="Nova variação?"
        onFechar={() => setVariar(false)}
        acoes={
          <>
            <button
              className="btn btn--principal"
              onClick={() => {
                setVariar(false);
                void salvarConfig(novaVariacao(config, Date.now()), { depoisDeGravar: true });
                setMsgDivisao('Nova variação aplicada: veja os treinos.');
              }}
            >
              Trocar os acessórios
            </button>
            <button className="btn btn--fantasma" onClick={() => setVariar(false)}>
              Manter como está
            </button>
          </>
        }
      >
        <p>
          Os exercícios principais continuam. Os acessórios trocam por outros do mesmo grupo e
          movimento. O histórico e a sugestão de carga continuam por exercício.
        </p>
      </Dialogo>

      <Dialogo
        aberto={!!pendente}
        titulo="Restaurar backup?"
        onFechar={() => setPendente(null)}
        acoes={
          <>
            <button className="btn btn--principal" onClick={confirmarImportar}>
              Restaurar
            </button>
            <button className="btn btn--fantasma" onClick={() => setPendente(null)}>
              Cancelar
            </button>
          </>
        }
      >
        <p className="muted">
          O backup tem {pendente?.sessoes.length ?? 0} treinos. Os dados atuais deste aparelho serão
          substituídos.
        </p>
      </Dialogo>

      <Dialogo
        aberto={apagar}
        titulo="Apagar tudo?"
        onFechar={() => setApagar(false)}
        acoes={
          <>
            <button className="btn btn--perigo" onClick={confirmarApagar}>
              Apagar definitivamente
            </button>
            <button className="btn btn--fantasma" onClick={() => setApagar(false)}>
              Cancelar
            </button>
          </>
        }
      >
        <p className="muted">
          Histórico, cargas e configurações serão apagados deste aparelho. Não dá para desfazer.
        </p>
      </Dialogo>
    </main>
  );
}
