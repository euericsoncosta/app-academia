import type { PecaProps } from './equipamentos';
import {
  LegPressBase,
  LegPressCarro,
  PegadaAlavanca,
  PuxadorBarra,
  PuxadorBase,
  RoloCoxa,
  SupinoMaquina,
} from './equipamentos';

export const PECAS: Record<string, (p: PecaProps) => React.ReactElement> = {
  legPressBase: LegPressBase,
  legPressCarro: LegPressCarro,
  supinoMaquina: SupinoMaquina,
  pegadaAlavanca: PegadaAlavanca,
  puxadorBase: PuxadorBase,
  puxadorBarra: PuxadorBarra,
  roloCoxa: RoloCoxa,
};
