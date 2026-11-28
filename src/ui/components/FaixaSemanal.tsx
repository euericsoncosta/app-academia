import { IconeCheck } from '../svg/Icones';

const DIAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const NOMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

export function FaixaSemanal({ dias, hoje }: { dias: boolean[]; hoje: number }) {
  return (
    <ol
      className="semana"
      aria-label="Treinos desta semana"
      style={{ listStyle: 'none', margin: 0, padding: 0 }}
    >
      {DIAS.map((d, i) => (
        <li
          key={i}
          className={`semana__dia ${i === hoje ? 'semana__dia--hoje' : ''}`}
          aria-label={`${NOMES[i]}: ${dias[i] ? 'treinou' : 'sem treino'}${i === hoje ? ' (hoje)' : ''}`}
        >
          <span aria-hidden="true">{d}</span>
          <span
            className={`semana__marca ${dias[i] ? 'semana__marca--feito' : ''}`}
            aria-hidden="true"
          >
            {dias[i] && <IconeCheck tamanho={16} />}
          </span>
        </li>
      ))}
    </ol>
  );
}
