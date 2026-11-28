// Falha se houver cor literal (hex, rgb, hsl ou nomes comuns) fora de src/theme.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const RAIZ = 'src';
const PERMITIDO = join('src', 'theme');
const PADRAO =
  /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\b(?:white|black|red|green|blue|gray|grey|yellow|orange)\b(?=\s*[;'"}])/g;

function* arquivos(d) {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) yield* arquivos(p);
    else if (/\.(tsx?|css)$/.test(n)) yield p;
  }
}

let erros = 0;
for (const f of arquivos(RAIZ)) {
  if (f.startsWith(PERMITIDO)) continue;
  readFileSync(f, 'utf8')
    .split('\n')
    .forEach((linha, i) => {
      for (const m of linha.matchAll(PADRAO)) {
        console.error(`${f}:${i + 1}: cor fora dos tokens: ${m[0]}`);
        erros++;
      }
    });
}
if (erros) process.exit(1);
console.log('check-colors: ok (nenhuma cor fora de src/theme)');
