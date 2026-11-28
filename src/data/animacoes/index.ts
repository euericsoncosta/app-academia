import type { AnimacaoExercicio } from '../../core/animacao';
import abdominalMaquina from './abdominal-maquina.json';
import cadeiraAbdutora from './cadeira-abdutora.json';
import cadeiraAdutora from './cadeira-adutora.json';
import cadeiraExtensora from './cadeira-extensora.json';
import desenvolvimentoMaquina from './desenvolvimento-maquina.json';
import elevacaoLateralMaquina from './elevacao-lateral-maquina.json';
import legPress45 from './leg-press-45.json';
import mesaFlexora from './mesa-flexora.json';
import panturrilhaSentado from './panturrilha-sentado.json';
import puxadaFrontal from './puxada-frontal.json';
import remadaBaixaPolia from './remada-baixa-polia.json';
import remadaSentadaMaquina from './remada-sentada-maquina.json';
import roscaBicepsMaquina from './rosca-biceps-maquina.json';
import roscaPoliaBaixa from './rosca-polia-baixa.json';
import supinoMaquina from './supino-maquina.json';
import tricepsPoliaCorda from './triceps-polia-corda.json';
import voadorPeckDeck from './voador-peck-deck.json';

/** Animações por id de exercício (um JSON por exercício, gerados a partir de alvos biomecânicos). */
export const animacoes: Record<string, AnimacaoExercicio> = Object.fromEntries(
  (
    [
      abdominalMaquina,
      cadeiraAbdutora,
      cadeiraAdutora,
      cadeiraExtensora,
      desenvolvimentoMaquina,
      elevacaoLateralMaquina,
      legPress45,
      mesaFlexora,
      panturrilhaSentado,
      puxadaFrontal,
      remadaBaixaPolia,
      remadaSentadaMaquina,
      roscaBicepsMaquina,
      roscaPoliaBaixa,
      supinoMaquina,
      tricepsPoliaCorda,
      voadorPeckDeck,
    ] as unknown as AnimacaoExercicio[]
  ).map((a) => [a.id, a]),
);

export function animacaoDe(exercicioId: string): AnimacaoExercicio | undefined {
  return animacoes[exercicioId];
}
