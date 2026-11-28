import { defineConfig } from 'vitest/config';

// Configuração só do gerador de animações (não roda no `npm test`).
export default defineConfig({
  test: { include: ['scripts/animacoes/gerar.test.ts'], root: '.' },
});
