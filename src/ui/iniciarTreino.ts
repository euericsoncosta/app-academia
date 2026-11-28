import { aquecimentoAtivo, iniciarPlayer, type Config, type Programa } from '../core';
import { itensAquecimento } from '../data';
import { repo } from '../storage';
import { novoId } from './formato';

export async function iniciarTreino(programa: Programa, dia: number, config: Config) {
  const d = programa.dias[dia];
  if (!d) throw new Error('Dia inválido');
  const estado = iniciarPlayer({
    sessaoId: novoId(),
    programaId: programa.id,
    dia,
    itens: aquecimentoAtivo(config) ? [...itensAquecimento(), ...d.itens] : d.itens,
    agora: Date.now(),
    ajusteDescanso: config.ajusteDescanso,
  });
  await repo.salvarSessaoAtiva(estado);
  return estado;
}
