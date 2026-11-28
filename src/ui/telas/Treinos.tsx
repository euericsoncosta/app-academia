import { Link } from 'react-router-dom';
import { duracaoEstimadaSeg, indiceTreinoDoDia } from '../../core';
import { programaDoNivel } from '../../data';
import { useApp } from '../contexto';
import { duracaoHumana } from '../formato';

export function Treinos() {
  const { config, sessoes } = useApp();
  const programa = programaDoNivel(config.nivel);
  const proximo = indiceTreinoDoDia(programa, sessoes);
  return (
    <main className="tela">
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">Seu programa</p>
        <h1>{programa.nome}</h1>
        <p className="muted pequeno">
          {programa.diasPorSemana} treinos em rotação. Faça na ordem, descansando pelo menos um dia
          entre treinos do mesmo grupo.
        </p>
      </header>
      <ul className="lista">
        {programa.dias.map((d, i) => (
          <li key={d.titulo}>
            <Link
              to={`/treino/${i}`}
              className={`card card--link pilha ${i === proximo ? 'card--destaque' : ''}`}
              style={{ gap: 'var(--sp-1)' }}
            >
              {i === proximo && (
                <span className="rotulo" style={{ color: 'var(--color-primary)' }}>
                  Próximo
                </span>
              )}
              <h2>{d.titulo}</h2>
              <p>{d.foco}</p>
              <p className="muted pequeno">
                {d.itens.length} exercícios · ~
                {duracaoHumana(duracaoEstimadaSeg(d, config.ajusteDescanso))}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
