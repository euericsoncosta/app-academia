/** Rótulos em português para chaves do core (exibição). */
import type { FiltroEquipamento, GrupoMuscular, Musculo, Nivel } from '../core';

export const NOME_GRUPO: Record<GrupoMuscular, string> = {
  peito: 'Peito',
  costas: 'Costas',
  ombros: 'Ombros',
  biceps: 'Bíceps',
  triceps: 'Tríceps',
  quadriceps: 'Quadríceps',
  posterior: 'Posterior de coxa',
  gluteos: 'Glúteos',
  panturrilha: 'Panturrilha',
  abdomen: 'Abdômen',
};

export const NOME_MUSCULO: Record<Musculo, string> = {
  peitoral: 'Peitoral',
  deltoide: 'Deltoide (ombro)',
  triceps: 'Tríceps',
  dorsal: 'Dorsal (latíssimo)',
  trapezio: 'Trapézio e romboides',
  biceps: 'Bíceps',
  antebraco: 'Antebraço',
  quadriceps: 'Quadríceps',
  posterior: 'Posteriores da coxa',
  gluteos: 'Glúteos',
  adutores: 'Adutores (parte interna da coxa)',
  panturrilha: 'Panturrilha',
  abdomen: 'Abdômen',
  lombar: 'Lombar (eretores da coluna)',
};

export const NOME_NIVEL: Record<Nivel, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export const NOME_FILTRO_EQUIP: Record<FiltroEquipamento, string> = {
  maquinas: 'Máquinas',
  polia: 'Polia',
  halteres: 'Halteres',
  barra: 'Barra livre',
  barraFixa: 'Barra fixa',
  corporal: 'Peso corporal',
};
