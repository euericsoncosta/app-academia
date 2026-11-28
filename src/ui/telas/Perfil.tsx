import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { validarBackup, type Backup, type Nivel } from '../../core';
import { repo } from '../../storage';
import { vibracao, voz } from '../../platform';
import { useApp } from '../contexto';
import { Interruptor } from '../components/Interruptor';
import { Dialogo } from '../components/Dialogo';
import { SeloEmBreve } from '../components/SeloEmBreve';
import { exportarBackup } from '../exportarBackup';

const NIVEIS: { id: Nivel; nome: string }[] = [
  { id: 'iniciante', nome: 'Iniciante' },
  { id: 'intermediario', nome: 'Intermediário' },
  { id: 'avancado', nome: 'Avançado' },
];
const AJUSTES = [-30, -15, 0, 15, 30];

export function Perfil() {
  const { config, salvarConfig, recarregar, sessoes } = useApp();
  const nav = useNavigate();
  const arquivo = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [pendente, setPendente] = useState<Backup | null>(null);
  const [apagar, setApagar] = useState(false);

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
              onClick={() => salvarConfig({ nivel: n.id })}
            >
              {n.nome}
              {n.id !== 'iniciante' && <SeloEmBreve />}
            </button>
          ))}
        </div>
        {config.nivel !== 'iniciante' && (
          <p className="muted pequeno">
            Programa próprio para este nível chega na próxima versão. Até lá, você treina com o
            Iniciante ABC.
          </p>
        )}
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
              onClick={() => salvarConfig({ metaSemanal: n })}
            >
              {n}
            </button>
          ))}
        </div>
      </section>

      <section className="card pilha" aria-labelledby="t-alertas">
        <h2 className="h3" id="t-alertas">
          Alertas do descanso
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
        <Interruptor
          rotulo="Voz"
          descricao={voz.disponivel() ? 'Anuncia a próxima série' : 'Indisponível neste navegador'}
          ligado={config.voz}
          onMudar={(v) => {
            void salvarConfig({ voz: v });
            if (v) voz.falar('Voz ligada.');
          }}
        />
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
