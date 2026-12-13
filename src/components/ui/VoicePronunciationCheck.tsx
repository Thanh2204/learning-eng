import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Square, CheckCircle2, AlertCircle, RotateCcw, Volume2 } from 'lucide-react';
import { speechService } from '../../services/speechService';
import { useApp } from '../../context/AppContext';

export interface WordMatchResult {
  word: string;
  matched: boolean;
}

export interface PronunciationEvaluation {
  accuracy: number;
  spokenText: string;
  words: WordMatchResult[];
  missedWords: string[];
  feedbackVi: string;
}

function normalizeToken(w: string): string {
  return w
    .toLowerCase()
    .replace(/['’]s\b/g, 's')
    .replace(/[^a-z0-9]/g, '');
}

const CONTRACTION_EXPANSIONS: Record<string, string[]> = {
  im: ['i', 'am'],
  ive: ['i', 'have'],
  id: ['i', 'would'],
  ill: ['i', 'will'],
  dont: ['do', 'not'],
  doesnt: ['does', 'not'],
  didnt: ['did', 'not'],
  cant: ['can', 'not'],
  wont: ['will', 'not'],
  isnt: ['is', 'not'],
  arent: ['are', 'not'],
  wasnt: ['was', 'not'],
  werent: ['were', 'not'],
  youre: ['you', 'are'],
  were: ['we', 'are'],
  theyre: ['they', 'are'],
  thats: ['that', 'is'],
  its: ['it', 'is'],
  lets: ['let', 'us'],
  wouldnt: ['would', 'not'],
  couldnt: ['could', 'not'],
  shouldnt: ['should', 'not'],
};

function expandTokens(text: string): string[] {
  const raw = text.split(/\s+/).map(normalizeToken).filter(Boolean);
  const out: string[] = [];
  for (const t of raw) {
    if (CONTRACTION_EXPANSIONS[t]) {
      out.push(t, ...CONTRACTION_EXPANSIONS[t]);
    } else {
      out.push(t);
    }
  }
  return out;
}

export function evaluatePronunciation(targetText: string, spokenText: string): PronunciationEvaluation {
  const targetRawWords = targetText.trim().split(/\s+/).filter(Boolean);
  const spokenBag = new Set(expandTokens(spokenText));

  const words: WordMatchResult[] = targetRawWords.map((raw) => {
    const norm = normalizeToken(raw);
    if (!norm) return { word: raw, matched: true };
    if (spokenBag.has(norm)) return { word: raw, matched: true };
    const expanded = CONTRACTION_EXPANSIONS[norm];
    if (expanded && expanded.every((part) => spokenBag.has(part))) {
      return { word: raw, matched: true };
    }
    return { word: raw, matched: false };
  });

  const matchedCount = words.filter((w) => w.matched).length;
  const accuracy = words.length > 0 ? Math.round((matchedCount / words.length) * 100) : 0;
  const missedWords = words
    .filter((w) => !w.matched)
    .map((w) => w.word.replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, ''))
    .filter(Boolean);

  let feedbackVi = '';
  if (accuracy >= 90) {
    feedbackVi = 'Xuất sắc! Bạn phát âm rất rõ ràng và tự nhiên.';
  } else if (accuracy >= 70) {
    feedbackVi = `Khá tốt (${accuracy}%)! Hãy đọc chậm lại và nhấn rõ hơn các từ màu đỏ.`;
  } else {
    feedbackVi = `Độ khớp ${accuracy}%. Hãy nghe lại câu mẫu, tách cụm và đọc to rõ các âm cuối.`;
  }

  return {
    accuracy,
    spokenText,
    words,
    missedWords,
    feedbackVi,
  };
}

interface VoicePronunciationCheckProps {
  targetText: string;
  compact?: boolean;
  onEvaluated?: (result: PronunciationEvaluation) => void;
}

export const VoicePronunciationCheck: React.FC<VoicePronunciationCheckProps> = ({
  targetText,
  compact = true,
  onEvaluated,
}) => {
  const { data, notify } = useApp();
  const [expanded, setExpanded] = useState(!compact);
  const [listening, setListening] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<PronunciationEvaluation | null>(null);

  const stopSttRef = useRef<(() => void) | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      stopSttRef.current?.();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const handleCheckPronunciation = () => {
    if (listening) {
      stopSttRef.current?.();
      setListening(false);
      return;
    }
    setExpanded(true);
    setEvaluation(null);
    setListening(true);

    stopSttRef.current = speechService.startListening(
      (transcript) => {
        const res = evaluatePronunciation(targetText, transcript);
        setEvaluation(res);
        onEvaluated?.(res);
      },
      () => setListening(false),
      (err) => {
        notify(err, 'warning');
        setListening(false);
      },
      data.settings.speechVoiceLang
    );
  };

  const handleToggleAudioRecord = async () => {
    if (recordingAudio) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      setRecordingAudio(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      notify('Trình duyệt không hỗ trợ ghi âm micro (MediaRecorder).', 'warning');
      return;
    }
    try {
      setExpanded(true);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        if (audioUrl) URL.revokeObjectURL(audioUrl);
        setAudioUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((t) => t.stop());
      };
      rec.start();
      mediaRecorderRef.current = rec;
      setRecordingAudio(true);
    } catch {
      notify('Chưa cấp quyền micro để ghi âm.', 'warning');
    }
  };

  if (compact && !expanded) {
    return (
      <button
        type="button"
        onClick={() => setExpanded(true)}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-xs font-semibold transition-colors"
        title="Luyện đọc & kiểm tra phát âm"
      >
        <Mic className="w-3.5 h-3.5" />
        <span>Luyện đọc</span>
      </button>
    );
  }

  return (
    <div className="mt-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/80 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckPronunciation}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              listening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            {listening ? 'Đang nghe... (Bấm dừng)' : 'Đọc để chấm phát âm'}
          </button>

          <button
            type="button"
            onClick={handleToggleAudioRecord}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              recordingAudio
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-indigo-400'
            }`}
          >
            {recordingAudio ? (
              <>
                <Square className="w-3 h-3 fill-current" /> Dừng ghi âm
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5" /> Ghi âm nghe lại
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2">
          {evaluation && (
            <button
              type="button"
              onClick={() => setEvaluation(null)}
              className="text-[11px] text-slate-500 hover:text-indigo-600 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Thử lại
            </button>
          )}
          {compact && (
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="text-[11px] text-slate-400 hover:text-slate-600"
            >
              Thu gọn
            </button>
          )}
        </div>
      </div>

      {audioUrl && (
        <div className="flex items-center gap-2 pt-1">
          <span className="text-[11px] font-semibold text-slate-500 shrink-0">Giọng bạn:</span>
          <audio controls src={audioUrl} className="w-full h-8" />
        </div>
      )}

      {evaluation && (
        <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                evaluation.accuracy >= 80
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {evaluation.accuracy >= 80 ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              Độ khớp phát âm: {evaluation.accuracy}%
            </span>
            <span className="text-[11px] text-slate-400">
              Hệ thống nghe được: “{evaluation.spokenText}”
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5 leading-relaxed">
            {evaluation.words.map((w, i) => (
              <span
                key={i}
                className={`px-1.5 py-0.5 rounded-md text-xs font-semibold ${
                  w.matched
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 underline decoration-wavy'
                }`}
              >
                {w.word}
              </span>
            ))}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-300">{evaluation.feedbackVi}</p>
        </div>
      )}
    </div>
  );
};
