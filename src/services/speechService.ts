export interface SpeakOptions {
  lang?: 'en-US' | 'en-GB';
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

class SpeechService {
  private synth: SpeechSynthesis | null =
    typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;

  public isTtsSupported(): boolean {
    return this.synth !== null;
  }

  public stop(): void {
    if (this.synth) {
      this.synth.cancel();
    }
  }

  public speak(text: string, options: SpeakOptions = {}): void {
    if (!this.synth || !text.trim()) {
      options.onEnd?.();
      return;
    }

    this.synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = options.lang || 'en-US';
    utterance.lang = targetLang;
    utterance.rate = options.rate ?? 1.0;
    utterance.pitch = 1.0;

    const voices = this.synth.getVoices();
    const preferred =
      voices.find((v) => v.lang === targetLang && /Google|Natural|Samantha|Daniel|Microsoft/i.test(v.name)) ||
      voices.find((v) => v.lang === targetLang) ||
      voices.find((v) => v.lang.startsWith('en'));

    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => options.onEnd?.();

    this.synth.speak(utterance);
  }

  public isSttSupported(): boolean {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as Record<string, unknown>;
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }

  public startListening(
    onResult: (transcript: string) => void,
    onEnd: () => void,
    onError?: (err: string) => void,
    lang: string = 'en-US'
  ): (() => void) | null {
    if (typeof window === 'undefined') return null;
    const w = window as unknown as Record<string, new () => SpeechRecognitionLike>;
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      onError?.('Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói. Bạn vẫn có thể gõ câu trả lời trực tiếp.');
      onEnd();
      return null;
    }

    const recognition = new SpeechRec();
    recognition.lang = lang;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      if (text) onResult(text);
    };
    recognition.onerror = (event: { error?: string }) => {
      onError?.(event.error === 'not-allowed' ? 'Chưa cấp quyền truy cập micro.' : 'Không nhận diện được giọng nói, hãy thử lại.');
      onEnd();
    };
    recognition.onend = () => onEnd();

    try {
      recognition.start();
    } catch {
      onEnd();
    }

    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
    };
  }
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const speechService = new SpeechService();
