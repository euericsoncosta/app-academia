import {
  Alavanca,
  AssentoFrontal,
  Cabo,
  CarroTrilho,
  Disco,
  Estofado,
  Estrutura,
  Pegada,
  Pilha,
  type PecaProps,
} from './equipamentos';

/** Registro das primitivas de equipamento usadas pelos JSON de animação. */
export const PECAS: Record<string, (p: PecaProps) => React.ReactElement> = {
  estrutura: Estrutura,
  estofado: Estofado,
  disco: Disco,
  pilha: Pilha,
  cabo: Cabo,
  alavanca: Alavanca,
  pegada: Pegada,
  assentoFrontal: AssentoFrontal,
  carroTrilho: CarroTrilho,
};
