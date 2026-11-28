import type { Config } from './tipos';
import { CONFIG_PADRAO, INCREMENTOS_PADRAO, VERSAO_SCHEMA } from './tipos';
import { divisaoEfetiva, tipoDivisao } from './divisao';

/**
 * Normaliza uma config salva (de qualquer versão) para a atual.
 * Migração do aquecimento (até a v0.5.0 o padrão era desligado e não havia `incrementos`):
 * - `true` só podia ser escolha explícita: é mantido;
 * - `false` não dá para distinguir de "nunca mexeu": vira `null` (automático pelo nível).
 * A partir da v0.6.0, um `false` salvo junto com `incrementos` é escolha do usuário e é respeitado.
 */
export function normalizarConfig(salva: Partial<Config> | null | undefined): Config {
  const s = salva ?? {};
  const antiga = s.incrementos === undefined;
  const aquecimento =
    s.aquecimento === undefined || (antiga && s.aquecimento === false)
      ? null
      : (s.aquecimento as boolean | null);
  return {
    ...CONFIG_PADRAO,
    ...s,
    versao: VERSAO_SCHEMA,
    equipamentos: { ...CONFIG_PADRAO.equipamentos, ...(s.equipamentos ?? {}) },
    incrementos: { ...INCREMENTOS_PADRAO, ...(s.incrementos ?? {}) },
    aquecimento,
    conquistas: { ...(s.conquistas ?? {}) },
    semanasPerfeitas: [...(s.semanasPerfeitas ?? [])],
    comemorar: [...(s.comemorar ?? [])],
    exerciciosVistos: [...(s.exerciciosVistos ?? [])],
    // Até a v0.8.0 não havia escolha: quem já usava o app continua na divisão que usava (a legada
    // da meta) até escolher outra. Usuário novo (onboarding não concluído) fica na recomendada.
    divisao:
      s.divisao !== undefined
        ? s.divisao
        : s.onboardingConcluido
          ? tipoDivisao(s.metaSemanal ?? CONFIG_PADRAO.metaSemanal)
          : null,
  };
}

/** Aquecimento efetivo: escolha do usuário ou, se automático, ligado só para Iniciante. */
export function aquecimentoAtivo(config: Pick<Config, 'aquecimento' | 'nivel'>): boolean {
  return config.aquecimento ?? config.nivel === 'iniciante';
}

/**
 * Mudança de nível, meta ou divisão. Se o treino muda de fato (outra divisão em uso ou outro
 * nível), a rotação recomeça no 1º treino, o ciclo de variação recomeça e a variação volta à 0.
 * Mudar só a meta mantendo a mesma divisão (ex.: ABC de 3 para 6 dias) não recomeça nada.
 * O histórico nunca é apagado.
 */
export function mudarTreino(
  atual: Pick<Config, 'nivel' | 'metaSemanal' | 'divisao'>,
  parcial: Partial<Pick<Config, 'nivel' | 'metaSemanal' | 'divisao'>>,
  agora: number,
): Partial<Config> {
  const nova = { ...atual, ...parcial };
  const antes = divisaoEfetiva(atual);
  const depois = divisaoEfetiva(nova);
  const res: Partial<Config> = { ...parcial, divisao: depois };
  if (antes !== depois || atual.nivel !== nova.nivel) {
    res.divisaoDesde = agora;
    res.cicloDesde = agora;
    res.variacao = 0;
  }
  return res;
}

/**
 * Aviso (sem bloquear) para quem é iniciante e escolhe 5 ou 6 dias: começar com 3 a 4 dias costuma
 * bastar e deixa tempo para recuperar. Devolve o texto, ou null quando não há aviso.
 */
export function avisoMetaAlta(nivel: Config['nivel'], meta: number): string | null {
  if (nivel !== 'iniciante' || meta < 5) return null;
  return 'Começando agora? 3 a 4 dias por semana costumam bastar e deixam tempo para o corpo se recuperar. Dá para aumentar depois.';
}
