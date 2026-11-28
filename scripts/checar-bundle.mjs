// Trava de tamanho do bundle. Lê o dist/ (rode `npm run build` antes) e falha se o chunk principal
// (cru ou gzip) ou o precache total do service worker passarem dos limites em limites-bundle.json.
// Ao aumentar o bundle conscientemente num PR, registre os novos limites (npm run bundle:registrar)
// e explique o motivo no PR. Limites = medido + 2% de folga.
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const ARQUIVO = 'limites-bundle.json';
const DIST = 'dist';
const FOLGA = 1.02;
const registrar = process.argv.includes('--registrar');
const kb = (bytes) => Math.round((bytes / 1000) * 10) / 10;

// Chunk principal: o <script type="module"> do index.html.
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const m = html.match(/<script type="module"[^>]*src="[^"]*?(assets\/[^"]+\.js)"/);
if (!m) {
  console.error('Não achei o chunk principal no dist/index.html. Rode `npm run build` antes.');
  process.exit(1);
}
const principal = readFileSync(join(DIST, m[1]));

// Precache: todas as URLs do manifesto do Workbox no dist/sw.js.
const sw = readFileSync(join(DIST, 'sw.js'), 'utf8');
const urls = [...new Set([...sw.matchAll(/url:"([^"]+)"/g)].map((x) => x[1]))];
const precache = urls.reduce((total, u) => total + statSync(join(DIST, u)).size, 0);

const medido = {
  chunkPrincipalKb: kb(principal.length),
  chunkPrincipalGzipKb: kb(gzipSync(principal, { level: 9 }).length),
  precacheKb: kb(precache),
};

if (registrar) {
  const limites = Object.fromEntries(
    Object.entries(medido).map(([k, v]) => [k, Math.ceil(v * FOLGA * 10) / 10]),
  );
  writeFileSync(ARQUIVO, JSON.stringify({ ...limites, folga: '2%', medido }, null, 2) + '\n');
  console.log('Limites registrados:', limites, 'medido:', medido);
  process.exit(0);
}

const limites = JSON.parse(readFileSync(ARQUIVO, 'utf8'));
let falhou = false;
for (const [k, v] of Object.entries(medido)) {
  const ok = v <= limites[k];
  if (!ok) falhou = true;
  console.log(`${ok ? 'ok    ' : 'FALHOU'} ${k}: ${v} kB (limite ${limites[k]} kB)`);
}
console.log(`(${urls.length} arquivos no precache; chunk principal ${m[1]})`);
if (falhou) {
  console.error(
    'Bundle acima do limite. Reduza ou registre conscientemente: npm run bundle:registrar',
  );
  process.exit(1);
}
