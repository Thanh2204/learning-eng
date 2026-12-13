import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  PenTool,
  Play,
  Square,
  RotateCcw,
  Clock,
  CheckCircle2,
  Sparkles,
  Award,
  BookOpen,
  AlertTriangle,
  ArrowRight,
  Eye,
  EyeOff,
  Volume2,
  Briefcase,
  GraduationCap,
} from 'lucide-react';
import {
  IELTS_SPEAKING_MOCK_SETS,
  IeltsSpeakingMockSet,
  LEXICAL_UPGRADES,
  WRITING_TASK_PROMPTS,
  WritingTaskPrompt,
} from '../data/studioLabData';
import { useApp } from '../context/AppContext';
import { speechService } from '../services/speechService';
import { Badge, Card, ProgressBar, SpeakButton } from '../components/ui/CommonUI';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

// ============================================================================
// Tab 1: IELTS Speaking Mock Room
// ============================================================================
const IeltsSpeakingMockRoom: React.FC = () => {
  const { data, logQuickStudyActivity, notify } = useApp();
  const [selectedSetId, setSelectedSetId] = useState(IELTS_SPEAKING_MOCK_SETS[0].id);
  const mockSet: IeltsSpeakingMockSet =
    IELTS_SPEAKING_MOCK_SETS.find((s) => s.id === selectedSetId) || IELTS_SPEAKING_MOCK_SETS[0];

  const [partTab, setPartTab] = useState<'part1' | 'part2' | 'part3'>('part2');
  const [phase, setPhase] = useState<'idle' | 'prep' | 'speaking' | 'done'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [prepNotes, setPrepNotes] = useState('');
  const [transcript, setTranscript] = useState('');
  const [showModel, setShowModel] = useState(false);

  // Voice recording & STT
  const [sttActive, setSttActive] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const stopSttRef = useRef<(() => void) | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    setPhase('idle');
    setSecondsLeft(60);
    setPrepNotes('');
    setTranscript('');
    setShowModel(false);
    stopSttRef.current?.();
    setSttActive(false);
  }, [selectedSetId]);

  useEffect(() => {
    return () => {
      stopSttRef.current?.();
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Countdown timer for Prep (60s) and Speaking (120s)
  useEffect(() => {
    if (phase !== 'prep' && phase !== 'speaking') return;
    if (secondsLeft <= 0) {
      if (phase === 'prep') {
        setPhase('speaking');
        setSecondsLeft(120);
        notify('Hết 1 phút chuẩn bị! Bắt đầu nói Part 2 (2 phút).', 'info');
      } else {
        handleFinishSpeaking();
      }
      return;
    }
    const id = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const startAudioRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return;
    try {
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
    } catch {
      // optional mic recording
    }
  };

  const stopAudioRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleStartPrep = () => {
    setPhase('prep');
    setSecondsLeft(60);
    setShowModel(false);
  };

  const handleStartSpeakingNow = () => {
    setPhase('speaking');
    setSecondsLeft(120);
    void startAudioRecording();
  };

  const handleToggleDictation = () => {
    if (sttActive) {
      stopSttRef.current?.();
      setSttActive(false);
      return;
    }
    setSttActive(true);
    stopSttRef.current = speechService.startListening(
      (spoken) => setTranscript((prev) => (prev ? `${prev} ${spoken}` : spoken)),
      () => setSttActive(false),
      (err) => {
        notify(err, 'warning');
        setSttActive(false);
      },
      data.settings.speechVoiceLang
    );
  };

  const handleFinishSpeaking = () => {
    stopSttRef.current?.();
    setSttActive(false);
    stopAudioRecording();
    setPhase('done');
    logQuickStudyActivity(3, 0, 1);
    notify('Đã hoàn thành lượt thi thử IELTS Speaking & lưu tiến độ!', 'success');
  };

  const usedTargetVocab = useMemo(() => {
    const lower = transcript.toLowerCase();
    return mockSet.targetVocab.filter((v) => lower.includes(v.toLowerCase()));
  }, [transcript, mockSet.targetVocab]);

  const wordCount = useMemo(() => countWords(transcript), [transcript]);

  const estimatedBand = useMemo(() => {
    if (wordCount < 25) return '5.5';
    const vocabBonus = Math.min(1.5, usedTargetVocab.length * 0.35);
    const fluencyBonus = wordCount >= 120 ? 1.0 : wordCount >= 70 ? 0.6 : 0.2;
    const raw = Math.min(8.0, 5.5 + vocabBonus + fluencyBonus);
    return (Math.round(raw * 2) / 2).toFixed(1);
  }, [wordCount, usedTargetVocab.length]);

  return (
    <div className="space-y-5">
      {/* Topic Selector */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {IELTS_SPEAKING_MOCK_SETS.map((set) => {
          const active = set.id === mockSet.id;
          return (
            <button
              key={set.id}
              type="button"
              onClick={() => setSelectedSetId(set.id)}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
              }`}
            >
              <p className={`text-[11px] font-semibold ${active ? 'text-indigo-200' : 'text-indigo-600 dark:text-indigo-400'}`}>
                {set.cambridgeUnitRef}
              </p>
              <p className={`text-sm font-bold mt-1 leading-snug ${active ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                {set.title}
              </p>
            </button>
          );
        })}
      </div>

      {/* Part Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {([
            { id: 'part1', label: 'Part 1: Warm-up (3 câu)' },
            { id: 'part2', label: 'Part 2: Cue Card (1p + 2p)' },
            { id: 'part3', label: 'Part 3: Discussion (3 câu)' },
          ] as const).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPartTab(p.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                partTab === p.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <Badge variant="rose">{mockSet.bandTarget} Target</Badge>
      </div>

      {partTab === 'part1' || partTab === 'part3' ? (
        <Card className="p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {partTab === 'part1' ? 'IELTS Speaking Part 1 — Personal Questions' : 'IELTS Speaking Part 3 — Abstract Discussion'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {partTab === 'part1'
                ? 'Bấm nghe giám khảo đọc câu hỏi, sau đó trả lời tự nhiên trong 20–35 giây (2–3 câu mở rộng).'
                : 'Câu hỏi thảo luận sâu Band 7.0+: nêu quan điểm rõ ràng, giải thích lý do và đưa ví dụ xã hội.'}
            </p>
          </div>
          <div className="space-y-3">
            {(partTab === 'part1' ? mockSet.part1Questions : mockSet.part3Questions).map((q, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-lg bg-indigo-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{q}</p>
                </div>
                <SpeakButton text={q} label="Nghe câu hỏi" />
              </div>
            ))}
          </div>
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setPartTab(partTab === 'part1' ? 'part2' : 'part1')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              {partTab === 'part1' ? 'Chuyển sang Part 2 Cue Card' : 'Quay lại Part 1'}{' '}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </Card>
      ) : (
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Cue Card + Timer */}
          <Card className="lg:col-span-7 p-6 space-y-5">
            <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-indigo-950/50 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-800/60 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="indigo">IELTS Part 2 Cue Card</Badge>
                <SpeakButton text={`${mockSet.part2CueCard.prompt}. You should say: ${mockSet.part2CueCard.bullets.join('. ')}`} label="Nghe đề" />
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {mockSet.part2CueCard.prompt}
              </h3>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">You should say:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700 dark:text-slate-200">
                {mockSet.part2CueCard.bullets.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            {/* Exam Timer Panel */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                      phase === 'speaking'
                        ? 'bg-rose-600 text-white animate-pulse'
                        : phase === 'prep'
                        ? 'bg-amber-500 text-white'
                        : 'bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      {phase === 'idle' && 'Sẵn sàng thi thử chuẩn phòng thi'}
                      {phase === 'prep' && 'Giai đoạn 1: Chuẩn bị & Ghi dàn ý (1 phút)'}
                      {phase === 'speaking' && 'Giai đoạn 2: Đang nói Part 2 (2 phút)'}
                      {phase === 'done' && 'Đã hoàn thành lượt nói'}
                    </p>
                    <p className="text-2xl font-mono font-extrabold text-slate-900 dark:text-white">
                      {formatClock(secondsLeft)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {phase === 'idle' && (
                    <>
                      <button
                        type="button"
                        onClick={handleStartPrep}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Bắt đầu 1 phút chuẩn bị
                      </button>
                      <button
                        type="button"
                        onClick={handleStartSpeakingNow}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Mic className="w-3.5 h-3.5" /> Nói ngay (2 phút)
                      </button>
                    </>
                  )}
                  {phase === 'prep' && (
                    <button
                      type="button"
                      onClick={handleStartSpeakingNow}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Mic className="w-3.5 h-3.5" /> Bắt đầu nói ngay
                    </button>
                  )}
                  {phase === 'speaking' && (
                    <button
                      type="button"
                      onClick={handleFinishSpeaking}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" /> Kết thúc & Chấm điểm
                    </button>
                  )}
                  {phase === 'done' && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhase('idle');
                        setSecondsLeft(60);
                        setTranscript('');
                      }}
                      className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Luyện lại đề này
                    </button>
                  )}
                </div>
              </div>

              {(phase === 'prep' || phase === 'speaking') && (
                <ProgressBar
                  value={
                    phase === 'prep'
                      ? Math.round(((60 - secondsLeft) / 60) * 100)
                      : Math.round(((120 - secondsLeft) / 120) * 100)
                  }
                  color={phase === 'speaking' ? 'violet' : 'amber'}
                  size="sm"
                />
              )}
            </div>

            {/* Prep Notes & Transcript Box */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">
                  Dàn ý nhanh (1-Minute Prep Scratchpad)
                </label>
                <textarea
                  rows={2}
                  value={prepNotes}
                  onChange={(e) => setPrepNotes(e.target.value)}
                  placeholder="Ghi nhanh từ khóa cho 4 ý Cue Card (Who • Qualities • Memory • Why it matters)..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    Bài nói của bạn (Bấm Micro để thu giọng thành chữ hoặc tự ghi lại)
                  </label>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {wordCount} từ
                  </span>
                </div>
                <textarea
                  rows={4}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Bấm 'Thu giọng nói thành chữ' bên dưới khi bạn đang nói Part 2 để hệ thống tự đếm từ vựng Cambridge Band 7.0+ bạn đã áp dụng..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 mt-2">
                  <button
                    type="button"
                    onClick={handleToggleDictation}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 ${
                      sttActive
                        ? 'bg-rose-600 text-white animate-pulse'
                        : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100'
                    }`}
                  >
                    {sttActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                    {sttActive ? 'Đang nghe... Bấm dừng' : 'Thu giọng nói thành chữ'}
                  </button>

                  {phase !== 'done' && wordCount >= 15 && (
                    <button
                      type="button"
                      onClick={handleFinishSpeaking}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Chấm điểm bài nói
                    </button>
                  )}
                </div>
              </div>

              {audioUrl && (
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 flex items-center gap-3">
                  <Volume2 className="w-4 h-4 text-indigo-500 shrink-0" />
                  <span className="text-xs font-semibold shrink-0">Nghe lại bài nói:</span>
                  <audio controls src={audioUrl} className="w-full h-8" />
                </div>
              )}
            </div>
          </Card>

          {/* Right: Cambridge Vocab Checklist + Feedback + Model Answer */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  Từ vựng Cambridge Band 7.0+
                </h4>
                <Badge variant="emerald">
                  {usedTargetVocab.length}/{mockSet.targetVocab.length} đã dùng
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cố gắng lồng ghép ít nhất 3–4 từ vựng mục tiêu dưới đây vào bài nói; từ sẽ tự động sáng xanh khi bạn sử dụng.
              </p>
              <div className="flex flex-wrap gap-2">
                {mockSet.targetVocab.map((word) => {
                  const hit = usedTargetVocab.includes(word);
                  return (
                    <span
                      key={word}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
                        hit
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {hit ? '✓ ' : ''}
                      {word}
                    </span>
                  );
                })}
              </div>
            </Card>

            {phase === 'done' && (
              <Card className="p-5 border-2 border-emerald-200 dark:border-emerald-800/70 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                    <Award className="w-4 h-4" /> Đánh giá nhanh bài nói
                  </h4>
                  <Badge variant="emerald">Ước tính Band ~{estimatedBand}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-center">
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <p className="text-lg font-extrabold text-slate-900 dark:text-white">{wordCount}</p>
                    <p className="text-[11px] text-slate-500">Tổng số từ (mục tiêu ≥ 120)</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">
                    <p className="text-lg font-extrabold text-emerald-600 dark:text-emerald-400">
                      {usedTargetVocab.length}/{mockSet.targetVocab.length}
                    </p>
                    <p className="text-[11px] text-slate-500">Từ vựng Cambridge đã dùng</p>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {wordCount >= 110
                    ? 'Độ dài bài nói đạt chuẩn 1.5–2 phút! Hãy nghe lại bản ghi âm để tự kiểm tra nối âm, trọng âm và ngữ điệu.'
                    : 'Bài nói còn hơi ngắn so với chuẩn 2 phút Part 2. Hãy mở rộng thêm 1 ví dụ cụ thể và cảm xúc cá nhân.'}
                </p>
              </Card>
            )}

            <Card className="p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-indigo-500" /> Bài mẫu Band 7.5+ & Mẹo nói
                </h4>
                <button
                  type="button"
                  onClick={() => setShowModel((v) => !v)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1"
                >
                  {showModel ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {showModel ? 'Ẩn bài mẫu' : 'Xem bài mẫu'}
                </button>
              </div>
              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-500 dark:text-slate-400">
                {mockSet.tipsVi.map((tip, i) => (
                  <li key={i}>{tip}</li>
                ))}
              </ul>
              {showModel && (
                <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-900/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant="indigo">Band 7.5+ Model Answer</Badge>
                    <SpeakButton text={mockSet.modelPart2Answer} label="Nghe bài mẫu" />
                  </div>
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                    {mockSet.modelPart2Answer}
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Tab 2: Writing & Workplace Coach (IT/QA + IELTS Task 2)
// ============================================================================
const WritingWorkplaceCoach: React.FC = () => {
  const { logQuickStudyActivity, notify } = useApp();
  const [trackFilter, setTrackFilter] = useState<'all' | 'it_qa' | 'ielts_task2'>('all');
  const filteredTasks = useMemo(
    () => WRITING_TASK_PROMPTS.filter((t) => trackFilter === 'all' || t.track === trackFilter),
    [trackFilter]
  );

  const [selectedTaskId, setSelectedTaskId] = useState(WRITING_TASK_PROMPTS[0].id);
  const task: WritingTaskPrompt =
    WRITING_TASK_PROMPTS.find((t) => t.id === selectedTaskId) || WRITING_TASK_PROMPTS[0];

  const [draft, setDraft] = useState('');
  const [evaluated, setEvaluated] = useState(false);
  const [showModel, setShowModel] = useState(false);

  useEffect(() => {
    setDraft('');
    setEvaluated(false);
    setShowModel(false);
  }, [selectedTaskId]);

  const words = useMemo(() => countWords(draft), [draft]);

  const checklistStatus = useMemo(() => {
    const lower = draft.toLowerCase();
    return task.checklist.map((item) => ({
      ...item,
      done: item.keywords.some((kw) => lower.includes(kw.toLowerCase())),
    }));
  }, [draft, task.checklist]);

  const detectedUpgrades = useMemo(() => {
    if (!draft.trim()) return [];
    return LEXICAL_UPGRADES.filter((rule) => {
      rule.regex.lastIndex = 0;
      return rule.regex.test(draft);
    });
  }, [draft]);

  const usedTargetVocab = useMemo(() => {
    const lower = draft.toLowerCase();
    return task.targetVocab.filter((w) => lower.includes(w.toLowerCase()));
  }, [draft, task.targetVocab]);

  const checklistDoneCount = checklistStatus.filter((c) => c.done).length;

  const scorePct = useMemo(() => {
    const lengthScore = words >= task.minWords ? 30 : Math.round((words / task.minWords) * 30);
    const checkScore = Math.round((checklistDoneCount / Math.max(1, task.checklist.length)) * 45);
    const vocabScore = Math.min(25, usedTargetVocab.length * 6);
    const penalty = Math.min(10, detectedUpgrades.length * 3);
    return Math.max(0, Math.min(100, lengthScore + checkScore + vocabScore - penalty));
  }, [words, task.minWords, checklistDoneCount, task.checklist.length, usedTargetVocab.length, detectedUpgrades.length]);

  const handleEvaluate = () => {
    if (words < 20) {
      notify('Hãy viết ít nhất 20 từ để hệ thống phân tích chi tiết bài viết của bạn.', 'warning');
      return;
    }
    setEvaluated(true);
    logQuickStudyActivity(4, 0, 1);
    notify('Đã chấm bài viết & quét gợi ý nâng cấp từ vựng B2/C1!', 'success');
  };

  return (
    <div className="space-y-5">
      {/* Track Filter + Prompt Cards */}
      <div className="flex flex-wrap items-center gap-2">
        {([
          { id: 'all', label: `Tất cả đề viết (${WRITING_TASK_PROMPTS.length})` },
          { id: 'it_qa', label: 'IT & QA/QC Workplace' },
          { id: 'ielts_task2', label: 'IELTS Writing Task 2' },
        ] as const).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => {
              setTrackFilter(f.id);
              const first = WRITING_TASK_PROMPTS.find((t) => f.id === 'all' || t.track === f.id);
              if (first) setSelectedTaskId(first.id);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
              trackFilter === f.id
                ? 'bg-indigo-600 text-white'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-400'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredTasks.map((item) => {
          const active = item.id === task.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelectedTaskId(item.id)}
              className={`p-4 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
              }`}
            >
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                  active ? 'text-indigo-200' : item.track === 'it_qa' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {item.track === 'it_qa' ? <Briefcase className="w-3 h-3" /> : <GraduationCap className="w-3 h-3" />}
                {item.badge}
              </span>
              <p className={`text-sm font-bold mt-1 ${active ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                {item.title}
              </p>
              <p className={`text-[11px] mt-1 ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                Độ dài mục tiêu: {item.minWords}–{item.maxWords} từ
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Left: Writing Editor */}
        <Card className="lg:col-span-7 p-6 space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Badge variant={task.track === 'it_qa' ? 'emerald' : 'rose'}>{task.badge}</Badge>
              <span className="text-xs text-slate-500">
                Mục tiêu: {task.minWords}–{task.maxWords} từ
              </span>
            </div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{task.title}</h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {task.scenarioVi}
            </p>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100">
              <strong>Prompt:</strong> {task.promptEn}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-200">Bài viết của bạn (Tiếng Anh)</span>
              <span
                className={`font-semibold ${
                  words >= task.minWords ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {words} / {task.minWords}+ từ
              </span>
            </div>
            <textarea
              rows={9}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Bắt đầu viết bằng tiếng Anh tại đây... Hệ thống tự động kiểm tra checklist cấu trúc và phát hiện từ vựng A2/B1 có thể nâng cấp lên B2/C1 theo thời gian thực."
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowModel((v) => !v)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {showModel ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showModel ? 'Ẩn bài mẫu chuẩn' : 'Xem bài mẫu tham khảo'}
            </button>

            <button
              type="button"
              onClick={handleEvaluate}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              <Sparkles className="w-4 h-4" /> Chấm bài & Gợi ý nâng cấp
            </button>
          </div>

          {showModel && (
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 space-y-2">
              <div className="flex items-center justify-between">
                <Badge variant="emerald">Bài mẫu chuẩn (Professional / Band 7.5+)</Badge>
                <SpeakButton text={task.modelAnswer} label="Nghe bài mẫu" />
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
                {task.modelAnswer}
              </pre>
              <p className="text-xs text-emerald-700 dark:text-emerald-300 pt-1">
                <strong>Điểm cần học:</strong> {task.keyTakeawayVi}
              </p>
            </div>
          )}
        </Card>

        {/* Right: Real-time Checklist + Lexical Upgrade Coach */}
        <div className="lg:col-span-5 space-y-4">
          {evaluated && (
            <Card className="p-5 border-2 border-indigo-200 dark:border-indigo-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Award className="w-4 h-4" /> Kết quả đánh giá Writing
                </h4>
                <Badge variant={scorePct >= 75 ? 'emerald' : 'amber'}>{scorePct}/100 điểm</Badge>
              </div>
              <ProgressBar
                value={scorePct}
                color={scorePct >= 75 ? 'emerald' : 'amber'}
                size="md"
              />
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {scorePct >= 80
                  ? 'Bài viết rất mạch lạc, đủ ý cấu trúc và dùng từ vựng chuyên nghiệp!'
                  : scorePct >= 60
                  ? 'Khá tốt! Hãy bổ sung thêm các mục còn thiếu trong Checklist cấu trúc và nâng cấp vài từ cơ bản bên dưới.'
                  : 'Cần mở rộng thêm ý và áp dụng các từ vựng mục tiêu để đạt chuẩn B2/IELTS.'}
              </p>
            </Card>
          )}

          {/* Structure Checklist */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Checklist cấu trúc bài viết
              </h4>
              <Badge variant={checklistDoneCount === task.checklist.length ? 'emerald' : 'slate'}>
                {checklistDoneCount}/{task.checklist.length} đạt
              </Badge>
            </div>
            <div className="space-y-2">
              {checklistStatus.map((c, idx) => (
                <div
                  key={idx}
                  className={`p-2.5 rounded-xl border text-xs flex items-start gap-2 transition-colors ${
                    c.done
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-200'
                      : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 mt-0.5 ${c.done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'}`}
                  />
                  <span>{c.labelVi}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* Target Vocab */}
          <Card className="p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Từ vựng gợi ý nên dùng
              </h4>
              <Badge variant="indigo">
                {usedTargetVocab.length}/{task.targetVocab.length}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {task.targetVocab.map((w) => {
                const hit = usedTargetVocab.includes(w);
                return (
                  <span
                    key={w}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                      hit
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {hit ? '✓ ' : ''}
                    {w}
                  </span>
                );
              })}
            </div>
          </Card>

          {/* Smart Lexical Upgrade Scanner */}
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Nâng cấp từ vựng (A2/B1 → B2/C1)
              </h4>
              <Badge variant={detectedUpgrades.length > 0 ? 'amber' : 'emerald'}>
                {detectedUpgrades.length > 0 ? `${detectedUpgrades.length} gợi ý` : 'Rất tự nhiên'}
              </Badge>
            </div>
            {detectedUpgrades.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Khi bạn viết các từ cơ bản (như <em>very good, fix, make sure, a lot of, problem...</em>), bộ quét sẽ tự động đề xuất cách diễn đạt chuyên nghiệp hơn ngay tại đây.
              </p>
            ) : (
              <div className="space-y-2.5">
                {detectedUpgrades.map((u) => (
                  <div
                    key={u.basic}
                    className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50 space-y-1"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-900/60 text-rose-700 dark:text-rose-200 font-semibold line-through">
                        {u.basic}
                      </span>
                      <ArrowRight className="w-3 h-3 text-slate-400" />
                      {u.upgrades.map((up) => (
                        <span
                          key={up}
                          className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 font-bold"
                        >
                          {up}
                        </span>
                      ))}
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-300">{u.noteVi}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// Main Speaking & Writing Lab Page
// ============================================================================
export const SpeakingWritingLabPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'speaking' | 'writing'>('speaking');

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Speaking & Writing Studio
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Phòng thi thử IELTS Speaking (Part 1–2–3 có đồng hồ chuẩn) và Trợ lý luyện viết IT/QA & IELTS Task 2 có bộ quét nâng cấp từ vựng B2/C1.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('speaking')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'speaking'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Mic className="w-3.5 h-3.5" /> IELTS Speaking Mock
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('writing')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'writing'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" /> Writing & Workplace Coach
          </button>
        </div>
      </div>

      {activeTab === 'speaking' ? <IeltsSpeakingMockRoom /> : <WritingWorkplaceCoach />}
    </div>
  );
};
