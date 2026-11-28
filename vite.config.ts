/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { colors, cssVariables } from './src/theme/tokens.ts';

const BASE = '/app-academia/';

/** Injeta os tokens como variáveis CSS e o theme-color no HTML (primeira pintura já correta). */
function themeTokens(): Plugin {
  return {
    name: 'forja-theme-tokens',
    transformIndexHtml(html) {
      return html
        .replace('</head>', `<style id="tokens">${cssVariables()}</style></head>`)
        .replaceAll('%THEME_COLOR%', colors.bg);
    },
  };
}

import { execSync } from 'node:child_process';
import pkg from './package.json' with { type: 'json' };

/** Hash curto do commit: GITHUB_SHA no CI, git local, ou "dev". */
function commitCurto(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short=7 HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
  } catch {
    return 'dev';
  }
}

export default defineConfig({
  base: BASE,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_COMMIT__: JSON.stringify(commitCurto()),
  },
  plugins: [
    react(),
    themeTokens(),
    VitePWA({
      // O SW novo espera; o app mostra "Nova versão disponível" (fora de treino ativo).
      registerType: 'prompt',
      injectRegister: false,
      // Os ícones de public/icons já entram pelo globPatterns; sem includeAssets e sem
      // includeManifestIcons, cada arquivo aparece uma vez só no manifesto do precache.
      includeManifestIcons: false,
      manifest: {
        id: BASE,
        name: 'FORJA — Treino guiado',
        short_name: 'FORJA',
        description: 'A força é forjada série a série. Treino de musculação guiado, offline.',
        lang: 'pt-BR',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        background_color: colors.bg,
        theme_color: colors.bg,
        categories: ['health', 'fitness', 'sports'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: 'icons/icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,json}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    // scripts/docs: o teste que confere docs/volume-semanal.md (precisa de tipos do Node).
    include: ['src/**/*.test.ts', 'scripts/docs/**/*.test.ts'],
    environment: 'node',
  },
});
