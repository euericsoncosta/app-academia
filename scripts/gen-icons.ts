/**
 * Gera os ícones do PWA a partir de um SVG desenhado aqui (kettlebell + faísca).
 * Uso: npm run icons  (requer Chromium/Playwright instalado na máquina)
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { colors } from '../src/theme/tokens.ts';

const require = createRequire(import.meta.url);

/** `escala` < 1 encolhe o desenho para caber na zona segura do ícone maskable. */
function svgIcone(escala = 1, fundo = true): string {
  const t = (1 - escala) * 256;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  ${fundo ? `<rect width="512" height="512" fill="${colors.bg}"/>` : ''}
  <g transform="translate(${t} ${t}) scale(${escala})">
    <path d="M162 262 V186 Q162 118 230 118 H282 Q350 118 350 186 V262" fill="none" stroke="${colors.primary}" stroke-width="44" stroke-linejoin="round"/>
    <path d="M178 448 A146 146 0 1 1 334 448 Z" fill="${colors.primary}"/>
    <rect x="166" y="440" width="180" height="30" rx="15" fill="${colors.primary}"/>
    <path d="M280 236 L232 330 H272 L246 412 L330 306 H288 L318 236 Z" fill="${colors.bg}"/>
  </g>
</svg>`;
}

const dir = 'public/icons';
mkdirSync(dir, { recursive: true });
writeFileSync(`${dir}/favicon.svg`, svgIcone(0.92));
writeFileSync(`${dir}/icon.svg`, svgIcone(1));

const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
const alvos: [string, number, number][] = [
  ['icon-192.png', 192, 0.92],
  ['icon-512.png', 512, 0.92],
  ['icon-maskable-512.png', 512, 0.72],
  ['apple-touch-icon.png', 180, 0.8],
];
for (const [nome, px, escala] of alvos) {
  await page.setViewportSize({ width: px, height: px });
  const svg = svgIcone(escala).replace('<svg ', `<svg width="${px}" height="${px}" `);
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  await page.locator('svg').screenshot({ path: `${dir}/${nome}`, omitBackground: false });
  console.log('gerado', nome);
}
await browser.close();
