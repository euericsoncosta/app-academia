// Trava de contagem de testes: roda o Vitest e falha se algum teste falhar ou se o número de
// testes cair abaixo do mínimo registrado em testes-minimos.json. Ao adicionar testes num PR,
// atualize o mínimo conscientemente (npm run test:registrar).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ARQUIVO = 'testes-minimos.json';
const registrar = process.argv.includes('--registrar');
const saida = join(mkdtempSync(join(tmpdir(), 'forja-testes-')), 'vitest.json');

try {
  execFileSync('npx', ['vitest', 'run', '--reporter=json', `--outputFile=${saida}`], {
    stdio: ['ignore', 'ignore', 'inherit'],
  });
} catch {
  // Falhas de teste aparecem no relatório abaixo.
}

const r = JSON.parse(readFileSync(saida, 'utf8'));
const total = r.numTotalTests;
const falhas = r.numFailedTests;
const minimo = JSON.parse(readFileSync(ARQUIVO, 'utf8')).minimo;

if (registrar) {
  if (falhas > 0) {
    console.error(`Não registro: ${falhas} teste(s) falhando.`);
    process.exit(1);
  }
  writeFileSync(ARQUIVO, JSON.stringify({ minimo: total }, null, 2) + '\n');
  console.log(`Mínimo registrado: ${minimo} → ${total} testes.`);
  process.exit(0);
}

console.log(`Testes: ${total} (mínimo registrado: ${minimo}), falhas: ${falhas}.`);
if (falhas > 0) {
  console.error(`FALHOU: ${falhas} teste(s) falhando.`);
  process.exit(1);
}
if (total < minimo) {
  console.error(
    `FALHOU: o número de testes caiu de ${minimo} para ${total}. ` +
      'Se a remoção foi intencional, rode "npm run test:registrar" e explique no PR.',
  );
  process.exit(1);
}
