/**
 * Textos longos dos exercícios. Importado SÓ pelas telas carregadas sob demanda (prévia, player,
 * biblioteca), para não pesar no chunk principal.
 */
import type { TextosExercicio } from '../core/tipos';
import textosJson from './exercicios-textos.json';

const textos = textosJson as Record<string, TextosExercicio>;
const VAZIO: TextosExercicio = { instrucoes: [], dica: '', respiracao: '', erros: [] };

export function textosDe(exercicioId: string): TextosExercicio {
  return textos[exercicioId] ?? VAZIO;
}

export const todosOsTextos: Readonly<Record<string, TextosExercicio>> = textos;
