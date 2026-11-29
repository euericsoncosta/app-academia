import type { AnimacaoExercicio } from '../../core/animacao';
import abdominalMaquina from './abdominal-maquina.json';
import abdominalSolo from './abdominal-solo.json';
import agachamentoGoblet from './agachamento-goblet.json';
import barraFixa from './barra-fixa.json';
import cadeiraAbdutora from './cadeira-abdutora.json';
import cadeiraAdutora from './cadeira-adutora.json';
import cadeiraExtensora from './cadeira-extensora.json';
import cadeiraFlexora from './cadeira-flexora.json';
import crossoverPolia from './crossover-polia.json';
import desenvolvimentoHalteres from './desenvolvimento-halteres.json';
import desenvolvimentoMaquina from './desenvolvimento-maquina.json';
import elevacaoLateralHalteres from './elevacao-lateral-halteres.json';
import elevacaoLateralMaquina from './elevacao-lateral-maquina.json';
import elevacaoPelvica from './elevacao-pelvica.json';
import facePullPolia from './face-pull-polia.json';
import hiperextensao45 from './hiperextensao-45.json';
import flexaoDeBracos from './flexao-de-bracos.json';
import legPress45 from './leg-press-45.json';
import mesaFlexora from './mesa-flexora.json';
import panturrilhaEmPe from './panturrilha-em-pe.json';
import panturrilhaSentado from './panturrilha-sentado.json';
import puxadaFrontal from './puxada-frontal.json';
import remadaBaixaPolia from './remada-baixa-polia.json';
import remadaCurvadaBarra from './remada-curvada-barra.json';
import remadaCurvadaHalteres from './remada-curvada-halteres.json';
import remadaSentadaMaquina from './remada-sentada-maquina.json';
import roscaBicepsMaquina from './rosca-biceps-maquina.json';
import roscaDiretaBarra from './rosca-direta-barra.json';
import roscaHalteres from './rosca-halteres.json';
import roscaPoliaBaixa from './rosca-polia-baixa.json';
import stiff from './stiff.json';
import supinoMaquina from './supino-maquina.json';
import supinoRetoBarra from './supino-reto-barra.json';
import supinoRetoHalteres from './supino-reto-halteres.json';
import tricepsFrancesHalter from './triceps-frances-halter.json';
import tricepsPoliaCorda from './triceps-polia-corda.json';
import voadorPeckDeck from './voador-peck-deck.json';

/** Animações por id de exercício (um JSON por exercício, gerados por scripts/animacoes/gerar.test.ts). */
export const animacoes: Record<string, AnimacaoExercicio> = Object.fromEntries(
  (
    [
      abdominalMaquina,
      abdominalSolo,
      agachamentoGoblet,
      barraFixa,
      cadeiraAbdutora,
      cadeiraAdutora,
      cadeiraExtensora,
      cadeiraFlexora,
      crossoverPolia,
      desenvolvimentoHalteres,
      desenvolvimentoMaquina,
      elevacaoLateralHalteres,
      elevacaoLateralMaquina,
      elevacaoPelvica,
      facePullPolia,
      hiperextensao45,
      flexaoDeBracos,
      legPress45,
      mesaFlexora,
      panturrilhaEmPe,
      panturrilhaSentado,
      puxadaFrontal,
      remadaBaixaPolia,
      remadaCurvadaBarra,
      remadaCurvadaHalteres,
      remadaSentadaMaquina,
      roscaBicepsMaquina,
      roscaDiretaBarra,
      roscaHalteres,
      roscaPoliaBaixa,
      stiff,
      supinoMaquina,
      supinoRetoBarra,
      supinoRetoHalteres,
      tricepsFrancesHalter,
      tricepsPoliaCorda,
      voadorPeckDeck,
    ] as unknown as AnimacaoExercicio[]
  ).map((a) => [a.id, a]),
);

export function animacaoDe(exercicioId: string): AnimacaoExercicio | undefined {
  return animacoes[exercicioId];
}
