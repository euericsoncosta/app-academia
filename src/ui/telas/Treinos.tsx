import { Link } from 'react-router-dom';
import { divisaoEfetiva, duracaoEstimadaSeg, indiceTreinoDoDia } from '../../core';
import { explicacaoDivisao, nomeDivisao, programaAtual } from '../../data';
import { useApp } from '../contexto';
import { duracaoHumana } from '../formato';

export function Treinos() {
  const { config, sessoes } = useApp();
  const programa = programaAtual(config);
  const tipo = divisaoEfetiva(config);
  const proximo = indiceTreinoDoDia(programa, sessoes, config.divisaoDesde);
  return (
    <main className="tela">
      <header className="pilha" style={{ gap: 'var(--sp-1)' }}>
        <p className="rotulo">Seu programa</p>
        <h1>{nomeDivisao(tipo, config.metaSemanal)}</h1>
        <p className="muted pequeno">{explicacaoDivisao(tipo, config.metaSemanal, config.nivel)}</p>
        {config.variacao > 0 && (
          <p className="muted xs">Variação {config.variacao + 1} dos acessórios.</p>
        )}
        <p className="muted pequeno">
          Meta: {config.metaSemanal} treinos por semana. A rotação segue a ordem abaixo, em qualquer
          dia: o próximo treino é sempre o seguinte ao último que você fez.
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
