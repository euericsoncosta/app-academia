import { divisoesDaMeta, type Nivel, type TipoDivisao } from '../../core';
import { explicacaoDivisao, nomeDivisao } from '../../data';

interface Props {
  meta: number;
  nivel: Nivel;
  valor: TipoDivisao;
  rotuloId: string;
  onEscolher(t: TipoDivisao): void;
}

/** Divisões da meta, a recomendada primeiro (com selo), cada uma com uma linha de explicação. */
export function EscolhaDivisao({ meta, nivel, valor, rotuloId, onEscolher }: Props) {
  const opcoes = divisoesDaMeta(meta, nivel);
  return (
    <div
      role="radiogroup"
      aria-labelledby={rotuloId}
      className="pilha"
      style={{ gap: 'var(--sp-2)' }}
    >
      {opcoes.map((t, i) => {
        // Nome acessível curto (título + selo); a explicação vira a descrição.
        const id = `${rotuloId}-${t}`;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={valor === t}
            aria-labelledby={`${id}-nome${i === 0 ? ` ${id}-selo` : ''}`}
            aria-describedby={`${id}-desc`}
            className="opcao"
            data-divisao={t}
            onClick={() => onEscolher(t)}
          >
            <span className="linha" style={{ gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
              <span className="titulo" id={`${id}-nome`}>
                {nomeDivisao(t, meta)}
              </span>
              {i === 0 && (
                <span className="selo" id={`${id}-selo`}>
                  Recomendada
                </span>
              )}
            </span>
            <span className="muted pequeno" id={`${id}-desc`}>
              {explicacaoDivisao(t, meta, nivel)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
