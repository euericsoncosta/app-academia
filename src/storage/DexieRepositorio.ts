import Dexie, { type Table } from 'dexie';
import {
  normalizarConfig,
  VERSAO_SCHEMA,
  type Backup,
  type Config,
  type EstadoPlayer,
  type Sessao,
  type SerieRegistrada,
  type SessaoDoExercicio,
} from '../core';
import type { Repositorio } from './Repositorio';

interface SerieRow extends SerieRegistrada {
  id?: number;
}
interface KV<T> {
  chave: string;
  valor: T;
}

class ForjaDB extends Dexie {
  sessoes!: Table<Sessao, string>;
  series_registradas!: Table<SerieRow, number>;
  config!: Table<KV<Config>, string>;
  sessao_ativa!: Table<KV<EstadoPlayer>, string>;

  constructor(nome: string) {
    super(nome);
    // Versão do schema do IndexedDB. Para migrar: this.version(2).stores({...}).upgrade(tx => ...)
    this.version(VERSAO_SCHEMA).stores({
      sessoes: '&id, inicio, programaId',
      series_registradas: '++id, sessaoId, exercicioId, [exercicioId+sessaoId]',
      config: '&chave',
      sessao_ativa: '&chave',
    });
  }
}

const UNICA = 'atual';
const semId = ({ id: _id, ...r }: SerieRow): SerieRegistrada => r;

export class DexieRepositorio implements Repositorio {
  private db: ForjaDB;
  constructor(nome = 'forja') {
    this.db = new ForjaDB(nome);
  }

  async obterConfig(): Promise<Config> {
    const row = await this.db.config.get(UNICA);
    return normalizarConfig(row?.valor);
  }
  async salvarConfig(config: Config): Promise<void> {
    await this.db.config.put({ chave: UNICA, valor: { ...config, versao: VERSAO_SCHEMA } });
  }

  async salvarSessao(sessao: Sessao, series: SerieRegistrada[]): Promise<void> {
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
      await this.db.series_registradas.bulkAdd(b.series.map((s) => ({ ...s })));
      if (b.sessaoAtiva) await this.db.sessao_ativa.put({ chave: UNICA, valor: b.sessaoAtiva });
    });
  }

  async apagarTudo(): Promise<void> {
    await this.db.transaction('rw', this.db.tables, async () => {
      await Promise.all(this.db.tables.map((x) => x.clear()));
    });
  }
}
