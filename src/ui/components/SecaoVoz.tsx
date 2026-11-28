import { useEffect, useState } from 'react';
import { FALA_TESTE } from '../../core';
import { voz } from '../../platform';
import { useApp } from '../contexto';
import { Interruptor } from './Interruptor';

/**
 * Voz guiada (desligada por padrão). Só fala em português: sem voz pt no aparelho, avisa e fica
 * quieta. Respeita o interruptor de som.
 */
export function SecaoVoz() {
  const { config, salvarConfig } = useApp();
  // undefined = procurando; null = não há voz em português
  const [lang, setLang] = useState<string | null | undefined>(voz.disponivel() ? undefined : null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    if (!voz.disponivel()) return;
    let vivo = true;
    void voz.vozPortugues().then((l) => vivo && setLang(l));
    return () => {
      vivo = false;
    };
  }, []);

  const semVoz = lang === null;
  function testar() {
    if (!config.som) {
      setMsg('O som está desligado. Ligue o som para ouvir a voz.');
      return;
    }
    if (semVoz) {
      setMsg('Sem voz em português neste aparelho.');
      return;
    }
    voz.parar();
    voz.falar(FALA_TESTE);
    setMsg('Testando a voz…');
  }

  return (
    <div className="pilha" style={{ gap: 'var(--sp-2)' }} data-secao-voz>
      <Interruptor
        rotulo="Voz guiada"
        descricao="Anuncia exercício, série, carga e repetições, conta 3, 2, 1 no fim do descanso e avisa o próximo exercício."
        ligado={config.voz}
        onMudar={(v) => {
          if (!v) voz.parar();
          setMsg('');
          void salvarConfig({ voz: v });
        }}
      />
      {semVoz && (
        <p className="aviso" role="note" data-sem-voz-pt>
          {voz.disponivel()
            ? 'Este aparelho não tem voz em português. A voz guiada fica em silêncio (o app não fala em outro idioma).'
            : 'Este navegador não tem síntese de voz. A voz guiada fica em silêncio.'}
        </p>
      )}
      {lang && <p className="muted xs">Voz em português encontrada ({lang}).</p>}
      {config.voz && !config.som && (
        <p className="muted xs">O som está desligado: a voz também fica em silêncio.</p>
      )}
      <button
        type="button"
        className="btn"
        onClick={testar}
        disabled={!config.voz}
        aria-describedby={msg ? 'msg-voz' : undefined}
      >
        Testar voz
      </button>
      <p id="msg-voz" className="muted xs" role="status" aria-live="polite">
        {msg}
      </p>
    </div>
  );
}
