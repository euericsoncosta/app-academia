/** Ícones próprios em traço, herdam a cor via currentColor. */
interface P {
  tamanho?: number;
}
const base = (t: number) => ({
  width: t,
  height: t,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
});

export const IconeInicio = ({ tamanho = 24 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M3 11 12 4l9 7" />
    <path d="M5 10v10h5v-6h4v6h5V10" />
  </svg>
);
export const IconeTreinos = ({ tamanho = 24 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12" />
  </svg>
);
export const IconeHistorico = ({ tamanho = 24 }: P) => (
  <svg {...base(tamanho)}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
export const IconePerfil = ({ tamanho = 24 }: P) => (
  <svg {...base(tamanho)}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);
export const IconeExercicios = ({ tamanho = 24 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M4 5.5C4 4.7 4.7 4 5.5 4H11v16H5.5c-.8 0-1.5-.7-1.5-1.5z" />
    <path d="M20 5.5c0-.8-.7-1.5-1.5-1.5H13v16h5.5c.8 0 1.5-.7 1.5-1.5z" />
    <path d="M6.5 8h2M6.5 11h2M15.5 8h2M15.5 11h2" />
  </svg>
);
export const IconeBusca = ({ tamanho = 20 }: P) => (
  <svg {...base(tamanho)}>
    <circle cx="11" cy="11" r="6" />
    <path d="m20 20-4.5-4.5" />
  </svg>
);
export const IconeFechar = ({ tamanho = 24 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const IconeVoltar = ({ tamanho = 24 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
);
export const IconeMais = ({ tamanho = 20 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconeMenos = ({ tamanho = 20 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M5 12h14" />
  </svg>
);
export const IconeCheck = ({ tamanho = 20 }: P) => (
  <svg {...base(tamanho)}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
