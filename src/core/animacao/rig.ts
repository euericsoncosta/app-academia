/** Proporções do personagem (unidades do palco ≈ cm). Atlético, sem caricatura. */
export const COMPRIMENTOS = {
  tronco: 52, // quadril → ombro
  pescoco: 9,
  raioCabeca: 10,
  braco: 30,
  antebraco: 27,
  mao: 8,
  coxa: 44,
  canela: 42,
  pe: 20,
} as const;

/** Limites articulares (graus, na convenção de tipos.ts) usados na validação das animações. */
export const LIMITES = {
  cabeca: [-30, 30],
  ombro: [-30, 235],
  cotovelo: [-155, 0],
  punho: [-70, 70],
  quadril: [40, 200],
  joelho: [0, 150],
  tornozelo: [-135, -45],
} as const;

/** Tamanho do palco SVG. */
export const PALCO = { largura: 240, altura: 180, piso: 164 } as const;
