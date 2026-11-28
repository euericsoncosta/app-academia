/**
 * Tokens de design do FORJA. Fonte única de verdade:
 * - viram variáveis CSS (injetadas no <head> pelo vite.config.ts)
 * - alimentam o manifest do PWA e o gerador de ícones
 * - serão importados direto no app Expo (StyleSheet)
 */
export const colors = {
  bg: '#0F1115',
  surface: '#181B22',
  surfaceAlt: '#222632',
  border: '#2E3340',
  primary: '#C6F432',
  onPrimary: '#0F1115',
  secondary: '#38D6C4',
  warning: '#FFB020',
  danger: '#FF5A5F',
  text: '#F2F4F7',
  textMuted: '#8A93A6',
  /** Pele do personagem das animações (tom neutro quente). */
  pele: '#C99272',
} as const;

export const fontSize = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28, xxl: 40, display: 64 } as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 6: 24, 8: 32 } as const;

export const radius = { card: 12, pill: 999 } as const;

export const fonts = {
  heading: "'Barlow Condensed', 'Arial Narrow', sans-serif",
  body: "'Inter', system-ui, sans-serif",
} as const;

export const layout = { maxWidth: 480, buttonHeight: 56, navHeight: 64 } as const;

export type ColorToken = keyof typeof colors;

function kebab(s: string): string {
  return s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
}

/** Gera o bloco `:root { --color-bg: ...; }` a partir dos tokens. */
export function cssVariables(): string {
  const linhas: string[] = [];
  for (const [k, v] of Object.entries(colors)) linhas.push(`--color-${kebab(k)}: ${v};`);
  for (const [k, v] of Object.entries(fontSize)) linhas.push(`--fs-${k}: ${v}px;`);
  for (const [k, v] of Object.entries(space)) linhas.push(`--sp-${k}: ${v}px;`);
  linhas.push(`--radius-card: ${radius.card}px;`, `--radius-pill: ${radius.pill}px;`);
  linhas.push(`--font-heading: ${fonts.heading};`, `--font-body: ${fonts.body};`);
  linhas.push(
    `--max-width: ${layout.maxWidth}px;`,
    `--button-height: ${layout.buttonHeight}px;`,
    `--nav-height: ${layout.navHeight}px;`,
  );
  return `:root{${linhas.join('')}}`;
}
