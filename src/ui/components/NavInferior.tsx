import { NavLink } from 'react-router-dom';
import {
  IconeExercicios,
  IconeHistorico,
  IconeInicio,
  IconePerfil,
  IconeTreinos,
} from '../svg/Icones';

const ABAS = [
  { para: '/', rotulo: 'Início', Icone: IconeInicio, fim: true },
  { para: '/treinos', rotulo: 'Treinos', Icone: IconeTreinos, fim: false },
  { para: '/exercicios', rotulo: 'Exercícios', Icone: IconeExercicios, fim: false },
  { para: '/historico', rotulo: 'Histórico', Icone: IconeHistorico, fim: false },
  { para: '/perfil', rotulo: 'Perfil', Icone: IconePerfil, fim: false },
];

export function NavInferior() {
  return (
    <nav className="nav" aria-label="Navegação principal">
      <ul>
        {ABAS.map(({ para, rotulo, Icone, fim }) => (
          <li key={para}>
            <NavLink to={para} end={fim}>
              <Icone />
              <span>{rotulo}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
