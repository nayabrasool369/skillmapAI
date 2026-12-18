import type { LanguageCode } from '../types/skillmap.ts';

export const SUPPORTED_LANGUAGES: Array<{
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  greeting: string;
}> = [
  {
    code: 'en-US',
    label: 'English',
    nativeLabel: 'English',
    greeting: 'Ready to explore a skill world or tackle a challenge together?',
  },
  {
    code: 'es-ES',
    label: 'Spanish',
    nativeLabel: 'Español',
    greeting: '¿Listo para explorar un mundo de habilidades o resolver un reto juntos?',
  },
  {
    code: 'fr-FR',
    label: 'French',
    nativeLabel: 'Français',
    greeting: 'Prêt à explorer un monde de compétences ou à relever un défi ensemble ?',
  },
  {
    code: 'hi-IN',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    greeting: 'क्या आप आज एक नई स्किल दुनिया या कोडिंग चुनौती के लिए तैयार हैं?',
  },
  {
    code: 'ja-JP',
    label: 'Japanese',
    nativeLabel: '日本語',
    greeting: '今日も新しいスキルワールドやコーディング課題に挑戦しましょう！',
  },
  {
    code: 'de-DE',
    label: 'German',
    nativeLabel: 'Deutsch',
    greeting: 'Bereit, gemeinsam eine neue Lernwelt oder Coding-Challenge zu meistern?',
  },
];

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    SpeechRecognition?: unknown;
    webkitSpeechRecognition?: unknown;
  };
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

export function speakSkyMessage(
  text: string,
  language: LanguageCode,
  onStart?: () => void,
  onEnd?: () => void,
): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = language;
  utterance.rate = 1.02;
  utterance.pitch = 1.08;

  const voices = window.speechSynthesis.getVoices();
  const langPrefix = language.split('-')[0];
  const matchedVoice =
    voices.find((v) => v.lang === language) ||
    voices.find((v) => v.lang.startsWith(langPrefix));
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);
}

export function stopSkySpeech(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function startVoiceListening(
  language: LanguageCode,
  onTranscript: (text: string) => void,
  onError: (message: string) => void,
  onDone: () => void,
): () => void {
  if (!isSpeechRecognitionSupported()) {
    onError('Voice input is not supported in this browser. You can type your question directly.');
    onDone();
    return () => {};
  }

  const win = window as unknown as {
    SpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((e: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    webkitSpeechRecognition?: new () => {
      lang: string;
      interimResults: boolean;
      maxAlternatives: number;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: ((e: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
  };

  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) {
    onDone();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = language;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript;
    if (transcript) {
      onTranscript(transcript);
    }
  };

  recognition.onerror = (event) => {
    if (event.error !== 'aborted') {
      onError(
        event.error === 'not-allowed'
          ? 'Microphone access was denied. Enable mic permission or type below.'
          : `Voice recognition issue: ${event.error || 'unknown error'}`,
      );
    }
  };

  recognition.onend = () => {
    onDone();
  };

  try {
    recognition.start();
  } catch {
    onDone();
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      // ignore stop errors when already closed
    }
  };
}
