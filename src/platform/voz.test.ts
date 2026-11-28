import { describe, expect, it } from 'vitest';
import { escolherVozPortugues } from './index';

const v = (lang: string, name = lang, localService = false) => ({ lang, name, localService });

describe('escolha da voz', () => {
  it('pt-BR primeiro (local antes de remota), aceita pt_BR', () => {
    expect(
      escolherVozPortugues([v('en-US'), v('pt-BR', 'remota'), v('pt-BR', 'local', true)])?.name,
    ).toBe('local');
    expect(escolherVozPortugues([v('en-US'), v('pt_BR')])?.lang).toBe('pt_BR');
  });
  it('sem pt-BR usa outra variante de português; sem português nenhuma (nunca outro idioma)', () => {
    expect(escolherVozPortugues([v('en-US'), v('pt-PT')])?.lang).toBe('pt-PT');
    expect(escolherVozPortugues([v('en-US'), v('es-ES'), v('fr-FR')])).toBeNull();
    expect(escolherVozPortugues([])).toBeNull();
  });
});
