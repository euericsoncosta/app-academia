/**
 * Wrappers das APIs do dispositivo atrás de interfaces simples.
 * No Expo: expo-keep-awake, expo-haptics, expo-av e expo-speech.
 * Todas falham em silêncio quando a API não existe (ex.: vibração no iOS Safari).
 */

export interface TelaLigada {
  ativar(): Promise<void>;
  liberar(): Promise<void>;
}

export interface Vibracao {
  disponivel(): boolean;
  vibrar(padraoMs: number[]): void;
}

export interface Som {
  /** Chamar dentro de um gesto do usuário (iOS exige para liberar o áudio). */
  destravar(): void;
  bipe(vezes?: number): void;
}

export interface Voz {
  disponivel(): boolean;
  falar(texto: string): void;
}

type WakeLockSentinelLike = { release(): Promise<void>; released: boolean };

export function criarTelaLigada(): TelaLigada {
  let sentinela: WakeLockSentinelLike | null = null;
  let querAtivo = false;
  const pedir = async () => {
    try {
      const wl = (
        navigator as Navigator & {
          wakeLock?: { request(t: 'screen'): Promise<WakeLockSentinelLike> };
        }
      ).wakeLock;
      if (!wl || document.visibilityState !== 'visible') return;
      if (sentinela && !sentinela.released) return;
      sentinela = await wl.request('screen');
    } catch {
      /* sem suporte ou negado: segue sem wake lock */
    }
  };
  // O navegador solta o wake lock quando a aba some; pedimos de novo ao voltar.
  const aoVoltar = () => {
    if (querAtivo) void pedir();
  };
  return {
    async ativar() {
      querAtivo = true;
      document.addEventListener('visibilitychange', aoVoltar);
      await pedir();
    },
    async liberar() {
      querAtivo = false;
      document.removeEventListener('visibilitychange', aoVoltar);
      try {
        await sentinela?.release();
      } catch {
        /* ignorado */
      }
      sentinela = null;
    },
  };
}

export const vibracao: Vibracao = {
  disponivel: () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function',
  vibrar(padrao) {
    try {
      navigator.vibrate?.(padrao);
    } catch {
      /* ignorado */
    }
  },
};

let ctx: AudioContext | null = null;
export const som: Som = {
  destravar() {
    try {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx ??= new AC();
      if (ctx.state === 'suspended') void ctx.resume();
    } catch {
      ctx = null;
    }
  },
  bipe(vezes = 3) {
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.02;
    for (let i = 0; i < vezes; i++) {
      const osc = ctx.createOscillator();
      const ganho = ctx.createGain();
      const ini = t0 + i * 0.25;
      osc.type = 'square';
      osc.frequency.value = i === vezes - 1 ? 1175 : 880;
      ganho.gain.setValueAtTime(0.0001, ini);
      ganho.gain.exponentialRampToValueAtTime(0.25, ini + 0.01);
      ganho.gain.exponentialRampToValueAtTime(0.0001, ini + 0.15);
      osc.connect(ganho).connect(ctx.destination);
      osc.start(ini);
      osc.stop(ini + 0.16);
    }
  },
};

export const voz: Voz = {
  disponivel: () => typeof window !== 'undefined' && 'speechSynthesis' in window,
  falar(texto) {
    try {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = 'pt-BR';
      u.rate = 1.05;
      window.speechSynthesis.speak(u);
    } catch {
      /* ignorado */
    }
  },
};
