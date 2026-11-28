import type { Config, Sessao, SerieRegistrada } from './tipos';
import { VERSAO_SCHEMA } from './tipos';
import { normalizarConfig } from './config';
import type { EstadoPlayer } from './player';

export interface Backup {
  app: 'forja';
  versao: number;
  exportadoEm: number;
  config: Config;
  sessoes: Sessao[];
  series: SerieRegistrada[];
  sessaoAtiva: EstadoPlayer | null;
}

export type ResultadoValidacao = { ok: true; backup: Backup } | { ok: false; erro: string };

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';

function validarSessao(v: unknown): v is Sessao {
  return (
    isObj(v) &&
    isStr(v.id) &&
    isStr(v.programaId) &&
    isNum(v.dia) &&
    isNum(v.inicio) &&
    isNum(v.fim) &&
    isNum(v.duracaoSeg)
  );
}

function validarSerie(v: unknown): v is SerieRegistrada {
  return (
    isObj(v) &&
    isStr(v.sessaoId) &&
    isStr(v.exercicioId) &&
    isNum(v.numero) &&
    isNum(v.reps) &&
    isNum(v.cargaKg)
  );
}

/** Migra backups de versões antigas para a atual. Hoje só existe a v1. */
function migrar(dados: Record<string, unknown>): Record<string, unknown> {
  return dados;
}

export function validarBackup(entrada: unknown): ResultadoValidacao {
  if (!isObj(entrada) || entrada.app !== 'forja') {
    return { ok: false, erro: 'Arquivo não é um backup do FORJA.' };
  }
  if (!isNum(entrada.versao) || entrada.versao > VERSAO_SCHEMA) {
    return { ok: false, erro: 'Backup de uma versão mais nova do app. Atualize o FORJA.' };
  }
  const d = migrar(entrada);
  if (!Array.isArray(d.sessoes) || !d.sessoes.every(validarSessao)) {
    return { ok: false, erro: 'Sessões inválidas no backup.' };
  }
  if (!Array.isArray(d.series) || !d.series.every(validarSerie)) {
    return { ok: false, erro: 'Séries inválidas no backup.' };
  }
  const config: Config = normalizarConfig(isObj(d.config) ? (d.config as Partial<Config>) : null);
  const sessaoAtiva = isObj(d.sessaoAtiva) ? (d.sessaoAtiva as unknown as EstadoPlayer) : null;
  return {
    ok: true,
    backup: {
      app: 'forja',
      versao: VERSAO_SCHEMA,
      exportadoEm: isNum(d.exportadoEm) ? d.exportadoEm : 0,
      config,
      sessoes: d.sessoes,
      series: d.series,
      sessaoAtiva,
    },
  };
}
