import { lazy, Suspense } from 'react';
import type { GrupoMuscular } from '../../core';
import { temAnimacao } from '../../data/animacoes/ids';
import { IlustracaoGrupo } from '../svg/IlustracaoGrupo';

const ExercicioAnimado = lazy(() => import('./ExercicioAnimado'));

interface Props {
  exercicioId: string;
  grupo: GrupoMuscular;
  /** Largura máxima da animação (px). */
  largura?: number;
  controles?: boolean;
  /** Tamanho da ilustração genérica usada quando não há animação. */
  tamanhoIlustracao?: number;
}

/** Animação do exercício (rig 2D) quando existe; senão, a ilustração por grupo muscular. */
export function FiguraExercicio({
  exercicioId,
  grupo,
  largura = 320,
  controles = true,
  tamanhoIlustracao = 64,
}: Props) {
  const ilustracao = (
    <div className="item-ex__fig">
      <IlustracaoGrupo grupo={grupo} tamanho={tamanhoIlustracao} />
    </div>
  );
  if (!temAnimacao(exercicioId)) return ilustracao;
  return (
    <Suspense fallback={<div className="animacao-reserva" style={{ maxWidth: largura }} />}>
      <ExercicioAnimado id={exercicioId} largura={largura} controles={controles} />
    </Suspense>
  );
}
