import { resumoDoTreino } from '../../data';
import { useApp } from '../contexto';

/**
 * O efeito de nível e equipamento no treino: o que ele usa e, se o nível ficar quase igual a
 * outro por falta de equipamento, um aviso. `anunciar`: região viva só onde acabou de mudar.
 */
export function ResumoTreino({ anunciar }: { anunciar: boolean }) {
  const { config } = useApp();
  const { usa, parecido } = resumoDoTreino(config);
  return (
    <div className="pilha" style={{ gap: 'var(--sp-2)' }} data-resumo-treino>
      <p className="pequeno" role={anunciar ? 'status' : undefined} data-resumo-usa>
        {usa}
      </p>
      {parecido && (
        <p className="aviso-discreto" role="note" data-resumo-parecido>
          {parecido}
        </p>
      )}
    </div>
  );
}
