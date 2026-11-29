/**
 * docs/volume-semanal.md é GERADO a partir do core. Este teste falha se o documento ficar
 * desatualizado. Para regenerar: `npm run docs:volume`.
 */
import { expect, it } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  DIVISOES_POR_META,
  divisoesDaMeta,
  FAIXAS_VOLUME,
  PISO_META_2,
  GRUPOS,
  GRUPOS_PRINCIPAIS,
  gerarDivisao,
  TODO_EQUIPAMENTO,
  volumeSemanal,
} from '../../src/core/divisao';
import type { Nivel } from '../../src/core/tipos';
import { exercicio, exercicios, modelos, nomeDivisao } from '../../src/data';

const NIVEIS: [Nivel, string][] = [
  ['iniciante', 'Iniciante'],
  ['intermediario', 'Intermediário'],
  ['avancado', 'Avançado'],
];
const CURTO: Record<string, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  quadriceps: 'Quadr.',
  posterior: 'Post.',
  gluteos: 'Glút.',
  panturrilha: 'Pant.',
  abdomen: 'Abd.',
};
const NOME: Record<string, string> = {
  peito: 'peito',
  costas: 'costas',
  ombros: 'ombros',
  quadriceps: 'quadríceps',
  posterior: 'posterior de coxa',
};
const fmt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

function gerarDoc(): string {
  const l: string[] = [
    '# Volume semanal por grupo muscular',
    '',
    '> Gerado por `scripts/docs/volume.test.ts` a partir do core (`npm run docs:volume`). Não edite à mão.',
    '',
    'Séries por semana de cada grupo (média do ciclo: soma das séries do ciclo × meta ÷ treinos do ciclo),',
    'contando o grupo principal de cada exercício, com todo o equipamento marcado e a variação 0.',
    'Grupos principais (precisam de estímulo direto toda semana): ' +
      GRUPOS_PRINCIPAIS.map((g) => NOME[g]).join(', ') +
      '.',
    '',
    '## Faixas por nível',
    '',
    '| Nível | Grupos principais, meta 2 | Grupos principais, meta 3 a 6 | Demais grupos |',
    '| --- | --- | --- | --- |',
    ...NIVEIS.map(
      ([n, nome]) =>
        `| ${nome} | ${PISO_META_2} a ${FAIXAS_VOLUME[n].principal[1]} | ${FAIXAS_VOLUME[n].principal.join(' a ')} | ${FAIXAS_VOLUME[n].secundario.join(' a ')} |`,
    ),
    '',
    'Abaixo do piso, o gerador sobe séries (até 4 por exercício) e depois adiciona um acessório do grupo;',
    'acima do teto, tira séries (até 2) e depois remove acessórios.',
    '',
  ];
  for (const [n, nome] of NIVEIS) {
    l.push(`## ${nome}`, '', `| Meta | Divisão | ${GRUPOS.map((g) => CURTO[g]).join(' | ')} |`);
    l.push(`| --- | --- | ${GRUPOS.map(() => '---:').join(' | ')} |`);
    for (const meta of Object.keys(DIVISOES_POR_META))
      for (const [k, tipo] of divisoesDaMeta(Number(meta), n).entries()) {
        const p = gerarDivisao(n, Number(meta), modelos, exercicios, TODO_EQUIPAMENTO, { tipo });
        const v = volumeSemanal(p.dias, Number(meta), (id) => exercicio(id)?.grupo);
        const nomeD = nomeDivisao(tipo, Number(meta)) + (k === 0 ? ' (recomendada)' : '');
        l.push(`| ${meta} | ${nomeD} | ${GRUPOS.map((g) => fmt(v[g])).join(' | ')} |`);
      }
    l.push('');
  }
  return l.join('\n');
}

it('docs/volume-semanal.md está atualizado', () => {
  const arq = fileURLToPath(new URL('../../docs/volume-semanal.md', import.meta.url));
  const doc = gerarDoc();
  if (process.env.ATUALIZAR_DOCS) writeFileSync(arq, doc);
  expect(readFileSync(arq, 'utf8')).toBe(doc);
});
