let audioCtx: AudioContext | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let activeUtterance: SpeechSynthesisUtterance | null = null;
let speakTimer: number | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  gainValue: number
) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(gainValue, ctx.currentTime + startOffset + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playTapChime(): void {
  try {
    playTone(587.33, 0, 0.09, 'sine', 0.07);
  } catch {
    // Ignore audio restrictions
  }
}

export function playCorrectChime(enabled: boolean): void {
  if (!enabled) return;
  try {
    playTone(523.25, 0, 0.14, 'triangle', 0.12); // C5
    playTone(659.25, 0.09, 0.2, 'triangle', 0.13); // E5
  } catch {
    // Ignore audio restrictions
  }
}

export function playWrongTone(enabled: boolean): void {
  if (!enabled) return;
  try {
    playTone(230, 0, 0.16, 'sine', 0.11);
    playTone(185, 0.1, 0.22, 'sine', 0.1);
  } catch {
    // Ignore audio restrictions
  }
}

export function playCompleteFanfare(enabled: boolean): void {
  if (!enabled) return;
  try {
    playTone(523.25, 0, 0.16, 'triangle', 0.12); // C5
    playTone(659.25, 0.1, 0.16, 'triangle', 0.12); // E5
    playTone(783.99, 0.2, 0.18, 'triangle', 0.12); // G5
    playTone(1046.5, 0.32, 0.38, 'triangle', 0.14); // C6
  } catch {
    // Ignore audio restrictions
  }
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => {
    loadVoices();
  });
}

/**
 * Converts IAST-style Kannada transliterations into clean phonetic English
 * so Indian-English / English TTS voices pronounce every syllable naturally.
 */
function toSpeakablePhonetic(raw: string): string {
  return raw
    .replace(/·/g, ', ')
    .replace(/c(?=[aeiouāēīōū])/gi, (m) => (m === 'C' ? 'Ch' : 'ch'))
    .replace(/ā/g, 'aa')
    .replace(/Ā/g, 'Aa')
    .replace(/ī/g, 'ee')
    .replace(/Ī/g, 'Ee')
    .replace(/ū/g, 'oo')
    .replace(/Ū/g, 'Oo')
    .replace(/ē/g, 'ay')
    .replace(/Ē/g, 'Ay')
    .replace(/ō/g, 'oh')
    .replace(/Ō/g, 'Oh')
    .replace(/ṣ/g, 'sh')
    .replace(/Ṣ/g, 'Sh')
    .replace(/ś/g, 'sh')
    .replace(/Ś/g, 'Sh')
    .replace(/ṭ/g, 't')
    .replace(/Ṭ/g, 'T')
    .replace(/ḍ/g, 'd')
    .replace(/Ḍ/g, 'D')
    .replace(/ṇ/g, 'n')
    .replace(/Ṇ/g, 'N')
    .replace(/ḷ/g, 'l')
    .replace(/Ļ/g, 'L')
    .replace(/\.{2,}/g, '')
    .trim();
}

export interface SpeakResult {
  ok: boolean;
  usedFallbackVoice: boolean;
  message?: string;
}

/**
 * Speaks a Kannada word or phrase reliably across browsers:
 * 1. If a native Kannada (kn / kn-IN) voice is installed, speaks the Kannada script directly.
 * 2. Otherwise falls back to speaking the phonetic transliteration with an Indian-English
 *    (en-IN) or default English voice so users always hear real audio pronunciation.
 */
export function speakKannada(
  kannadaText: string,
  fallbackTranslit?: string,
  options?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): SpeakResult {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    playTapChime();
    return {
      ok: false,
      usedFallbackVoice: false,
      message: 'Speech playback is not supported in this browser.',
    };
  }

  const synth = window.speechSynthesis;
  const voices = loadVoices();

  const kannadaVoice = voices.find((v) => v.lang.toLowerCase().startsWith('kn'));
  const indianEnglishVoice = voices.find((v) => v.lang.toLowerCase() === 'en-in');
  const anyIndianVoice = voices.find((v) => v.lang.toLowerCase().endsWith('-in'));
  const anyEnglishVoice = voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  const defaultVoice = voices.find((v) => v.default) ?? voices[0];

  const useKannadaNative = Boolean(kannadaVoice);
  const chosenVoice = kannadaVoice ?? indianEnglishVoice ?? anyIndianVoice ?? anyEnglishVoice ?? defaultVoice;

  const fallbackText = fallbackTranslit ? toSpeakablePhonetic(fallbackTranslit) : '';
  const textToSpeak = useKannadaNative
    ? kannadaText
    : fallbackText || kannadaText;

  if (!textToSpeak.trim()) {
    return { ok: false, usedFallbackVoice: false, message: 'Nothing to pronounce.' };
  }

  try {
    if (speakTimer !== null) {
      window.clearTimeout(speakTimer);
      speakTimer = null;
    }

    const wasActive = synth.speaking || synth.pending;
    if (wasActive) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }

    const runSpeak = () => {
      try {
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        activeUtterance = utterance;

        if (chosenVoice) {
          utterance.voice = chosenVoice;
          utterance.lang = chosenVoice.lang;
        } else {
          utterance.lang = useKannadaNative ? 'kn-IN' : 'en-IN';
        }

        utterance.rate = useKannadaNative ? 0.85 : 0.82;
        utterance.pitch = 1;
        utterance.volume = 1;

        utterance.onstart = () => {
          options?.onStart?.();
        };
        utterance.onend = () => {
          if (activeUtterance === utterance) activeUtterance = null;
          options?.onEnd?.();
        };
        utterance.onerror = () => {
          if (activeUtterance === utterance) activeUtterance = null;
          options?.onEnd?.();
        };

        options?.onStart?.();
        synth.speak(utterance);
      } catch {
        options?.onEnd?.();
      }
    };

    if (wasActive) {
      speakTimer = window.setTimeout(runSpeak, 60);
    } else {
      runSpeak();
    }

    if (!useKannadaNative && fallbackText) {
      const hasVoices = voices.length > 0;
      return {
        ok: true,
        usedFallbackVoice: true,
        message: hasVoices
          ? `Playing phonetic pronunciation (“${fallbackText}”) — no Kannada voice pack is installed on this device.`
          : 'Playing pronunciation via your browser voice engine. If silent, check system volume or install a voice pack.',
      };
    }

    if (!useKannadaNative && voices.length === 0) {
      return {
        ok: true,
        usedFallbackVoice: true,
        message: 'Requested audio from your browser. If silent, check device sound or add a Kannada/English voice pack.',
      };
    }

    return { ok: true, usedFallbackVoice: false };
  } catch {
    playTapChime();
    options?.onEnd?.();
    return {
      ok: false,
      usedFallbackVoice: false,
      message: 'Could not start voice playback in this browser.',
    };
  }
}

let repeatCancelled = false;
let repeatTimeout: number | null = null;

export function stopRepeatingSpeech(): void {
  repeatCancelled = true;
  if (repeatTimeout !== null) {
    window.clearTimeout(repeatTimeout);
    repeatTimeout = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Repeats a word or sentence `times` times with a calm pause between repetitions
 * so beginners can absorb the sound and rhythm easily.
 */
export function speakKannadaRepeat(
  kannadaText: string,
  fallbackTranslit: string | undefined,
  times = 2,
  options?: {
    onStart?: () => void;
    onEnd?: () => void;
  }
): SpeakResult {
  stopRepeatingSpeech();
  repeatCancelled = false;

  let remaining = Math.max(1, times);
  let firstResult: SpeakResult = { ok: true, usedFallbackVoice: false };

  const step = (isFirst: boolean) => {
    if (repeatCancelled) {
      options?.onEnd?.();
      return;
    }
    remaining -= 1;
    const res = speakKannada(kannadaText, fallbackTranslit, {
      onStart: isFirst ? options?.onStart : undefined,
      onEnd: () => {
        if (repeatCancelled) {
          options?.onEnd?.();
          return;
        }
        if (remaining > 0) {
          repeatTimeout = window.setTimeout(() => step(false), 750);
        } else {
          options?.onEnd?.();
        }
      },
    });
    if (isFirst) firstResult = res;
    if (!res.ok) {
      options?.onEnd?.();
    }
  };

  step(true);
  return firstResult;
}

