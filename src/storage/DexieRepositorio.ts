import Dexie, { type Table } from 'dexie';
import {
  normalizarConfig,
  preencherFaixas,
  temFaixa,
  VERSAO_SCHEMA,
  type Faixa,
  type Backup,
  type Config,
  type EstadoPlayer,
  type Sessao,
  type SerieRegistrada,
  type SessaoDoExercicio,
} from '../core';
import type { Repositorio } from './Repositorio';

/**
 * Faixa de repetições vigente de um exercício para uma config (divisão atual). Injetada para o
 * storage não depender de `src/data`; sem ela, a série antiga vira faixa [reps, reps].
 */
export type InferirFaixa = (exercicioId: string, config: Config) => Faixa | null;
const semInferencia: InferirFaixa = () => null;

const ESQUEMA = {
  sessoes: '&id, inicio, programaId',
  series_registradas: '++id, sessaoId, exercicioId, [exercicioId+sessaoId]',
  config: '&chave',
  sessao_ativa: '&chave',
};

interface SerieRow extends SerieRegistrada {
  id?: number;
}
interface KV<T> {
  chave: string;
  valor: T;
}

const UNICA = 'atual';

class ForjaDB extends Dexie {
  sessoes!: Table<Sessao, string>;
  series_registradas!: Table<SerieRow, number>;
  config!: Table<KV<Config>, string>;
  sessao_ativa!: Table<KV<EstadoPlayer>, string>;

  constructor(nome: string, inferir: InferirFaixa) {
    super(nome);
    // Histórico de versões do IndexedDB. Nunca altere uma versão já publicada; crie a próxima.
    this.version(1).stores(ESQUEMA);
    // v2 (app 0.7.0): cada série guarda a faixa de reps vigente. As antigas recebem, uma única vez,
    // a faixa da divisão vigente NA MIGRAÇÃO, marcadas como `faixaInferida`.
    this.version(2)
      .stores(ESQUEMA)
      .upgrade(async (tx) => {
        const row = (await tx.table('config').get(UNICA)) as KV<Config> | undefined;
        const config = normalizarConfig(row?.valor);
        await tx
          .table('series_registradas')
          .toCollection()
          .modify((s: SerieRow) => {
            if (temFaixa(s)) return;
            const f = inferir(s.exercicioId, config) ?? [s.reps, s.reps];
            s.repsMin = f[0];
            s.repsMax = f[1];
            s.faixaInferida = true;
          });
      });
  }
}

const semId = ({ id: _id, ...r }: SerieRow): SerieRegistrada => r;

export class DexieRepositorio implements Repositorio {
  private db: ForjaDB;
  private inferir: InferirFaixa;
  constructor(nome = 'forja', inferir: InferirFaixa = semInferencia) {
    this.inferir = inferir;
    this.db = new ForjaDB(nome, inferir);
  }

  /** Completa a faixa de séries que chegaram sem ela (backup antigo, sessão ativa antiga). */
  private comFaixa(series: SerieRegistrada[], config: Config): SerieRegistrada[] {
    return preencherFaixas(series, (id) => this.inferir(id, config));
  }

  async obterConfig(): Promise<Config> {
    const row = await this.db.config.get(UNICA);
    return normalizarConfig(row?.valor);
  }
  async salvarConfig(config: Config): Promise<void> {
    await this.db.config.put({ chave: UNICA, valor: { ...config, versao: VERSAO_SCHEMA } });
  }

  async salvarSessao(sessao: Sessao, series: SerieRegistrada[]): Promise<void> {
    // Séries vindas de uma sessão ativa salva antes da v2 podem não ter faixa.
    if (!series.every(temFaixa)) series = this.comFaixa(series, await this.obterConfig());
    await this.db.transaction('rw', this.db.sessoes, this.db.series_registradas, async () => {
      await this.db.sessoes.put(sessao);
      await this.db.series_registradas.where('sessaoId').equals(sessao.id).delete();
      await this.db.series_registradas.bulkAdd(series.map((s) => ({ ...s })));
    });
  }
  async listarSessoes(): Promise<Sessao[]> {
    return await this.db.sessoes.orderBy('inicio').reverse().toArray();
  }
  async listarSeries(): Promise<SerieRegistrada[]> {
    return (await this.db.series_registradas.toArray()).map(semId);
  }
  async obterSessao(id: string) {
    const sessao = await this.db.sessoes.get(id);
    if (!sessao) return null;
    const series = (await this.db.series_registradas.where('sessaoId').equals(id).toArray()).map(
      semId,
    );
    return { sessao, series };
  }
  async obterUltimasCargas(exercicioId: string): Promise<SerieRegistrada[]> {
    const rows = await this.db.series_registradas
      .where('exercicioId')
      .equals(exercicioId)
      .toArray();
    if (rows.length === 0) return [];
    const ids = [...new Set(rows.map((r) => r.sessaoId))];
    const sessoes = (await this.db.sessoes.bulkGet(ids)).filter((s): s is Sessao => !!s);
    const ultima = sessoes.sort((a, b) => b.inicio - a.inicio)[0];
    if (!ultima) return [];
    return rows.filter((r) => r.sessaoId === ultima.id).map(semId);
  }
  async obterHistoricoExercicio(exercicioId: string, limite = 3): Promise<SessaoDoExercicio[]> {
    const rows = await this.db.series_registradas
      .where('exercicioId')
      .equals(exercicioId)
      .toArray();
    const ids = [...new Set(rows.map((r) => r.sessaoId))];
    const sessoes = (await this.db.sessoes.bulkGet(ids)).filter((s): s is Sessao => !!s);
    return sessoes
      .sort((a, b) => b.inicio - a.inicio)
      .slice(0, limite)
      .map((s) => ({
        inicio: s.inicio,
        series: rows.filter((r) => r.sessaoId === s.id).map(semId),
      }));
  }

  async obterSessaoAtiva(): Promise<EstadoPlayer | null> {
    return (await this.db.sessao_ativa.get(UNICA))?.valor ?? null;
  }
  async salvarSessaoAtiva(estado: EstadoPlayer): Promise<void> {
    await this.db.sessao_ativa.put({ chave: UNICA, valor: estado });
  }
  async limparSessaoAtiva(): Promise<void> {
    await this.db.sessao_ativa.delete(UNICA);
  }

  async exportar(): Promise<Backup> {
    const [config, sessoes, series, sessaoAtiva] = await Promise.all([
      this.obterConfig(),
      this.db.sessoes.toArray(),
      this.db.series_registradas.toArray(),
      this.obterSessaoAtiva(),
    ]);
    return {
      app: 'forja',
      versao: VERSAO_SCHEMA,
      exportadoEm: Date.now(),
      config,
      sessoes,
      series: series.map(semId),
      sessaoAtiva,
    };
  }

  async importar(b: Backup): Promise<void> {
    const t = this.db.tables;
    await this.db.transaction('rw', t, async () => {
      await Promise.all(t.map((x) => x.clear()));
      await this.db.config.put({ chave: UNICA, valor: b.config });
      await this.db.sessoes.bulkPut(b.sessoes);
      // Backup de schema 1: a faixa é inferida pela divisão da config DO BACKUP, uma única vez.
      const config = normalizarConfig(b.config);
      await this.db.series_registradas.bulkAdd(
        this.comFaixa(b.series, config).map((s) => ({ ...s })),
      );
      if (b.sessaoAtiva) await this.db.sessao_ativa.put({ chave: UNICA, valor: b.sessaoAtiva });
    });
  }

  async apagarTudo(): Promise<void> {
    await this.db.transaction('rw', this.db.tables, async () => {
      await Promise.all(this.db.tables.map((x) => x.clear()));
    });
  }
}
