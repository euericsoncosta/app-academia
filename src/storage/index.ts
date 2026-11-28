import { faixaVigenteDe } from '../data';
import { DexieRepositorio } from './DexieRepositorio';
import type { Repositorio } from './Repositorio';

export type { Repositorio };
export const repo: Repositorio = new DexieRepositorio('forja', faixaVigenteDe);
