/** Guia de segurança. Importado só pela tela do Guia (carregada sob demanda). */
import guiaJson from './guia.json';

export interface SecaoGuia {
  id: string;
  titulo: string;
  paragrafos: string[];
  lista?: string[];
  destaque?: string;
}
export const guia = guiaJson as { aviso: string; secoes: SecaoGuia[] };
