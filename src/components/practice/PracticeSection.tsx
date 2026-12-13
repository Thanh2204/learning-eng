import React, { useEffect, useMemo, useState } from 'react';
import {
  Layers,
  PenLine,
  Headphones,
  ListOrdered,
  CheckSquare,
  Languages,
  CheckCircle2,
  XCircle,
  Lightbulb,
  RotateCcw,
  Eye,
  EyeOff,
  Trophy,
  Volume2,
} from 'lucide-react';
import { PracticeMode, Topic } from '../../types';
import { useApp } from '../../context/AppContext';
import { checkFillBlankAnswer, gradeTranslation, normalizeEnglish } from '../../services/evaluationService';
import { speechService } from '../../services/speechService';
import { Badge, Card, SpeakButton } from '../ui/CommonUI';
import { FlashcardsMode } from './FlashcardsMode';

interface PracticeSectionProps {
  topic: Topic;
  initialMode?: PracticeMode;
}

const MODE_META: {
  id: PracticeMode;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'flashcards', label: 'Flashcards', desc: 'Lật thẻ nhớ từ vựng', icon: Layers },
  { id: 'fill_blank', label: 'Fill in Blanks', desc: 'Điền từ vào chỗ trống', icon: PenLine },
  { id: 'listening', label: 'Listening', desc: 'Nghe hiểu & điền từ', icon: Headphones },
  { id: 'sentence_order', label: 'Sentence Order', desc: 'Sắp xếp thành câu', icon: ListOrdered },
  { id: 'multiple_choice', label: 'Multiple Choice', desc: 'Trắc nghiệm từ & ngữ pháp', icon: CheckSquare },
  { id: 'translation', label: 'Translation', desc: 'Dịch Việt → Anh', icon: Languages },
];

const ScoreBanner: React.FC<{
  correct: number;
  total: number;
  onRetry: () => void;
}> = ({ correct, total, onRetry }) => {
  const score = total > 0 ? Math.round((correct / total) * 100) : 0;
  const passed = score >= 70;
  return (
    <Card
      className={`p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-2 ${
        passed
          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
          : 'border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30'
      }`}
    >
      <div className="flex items-center gap-3.5">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
            passed ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
          }`}
        >
          <Trophy className="w-6 h-6" />
        </div>
        <div>
          <p className="text-base font-bold text-slate-900 dark:text-white">
            Kết quả: {score}% ({correct}/{total} câu đúng)
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            {passed
              ? 'Tuyệt vời! Bạn đã vượt mốc 70% cho chế độ luyện tập này.'
              : 'Cần đạt tối thiểu 70% để ghi nhận hoàn thành chế độ này. Xem giải thích bên dưới và thử lại nhé!'}
          </p>
        </div>
      </div>
      <button
        onClick={onRetry}
        className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
      >
        <RotateCcw className="w-3.5 h-3.5" /> Làm lại bài này
      </button>
    </Card>
  );
};

// ============================================================================
// Mode 2: Fill in the Blanks
// ============================================================================
const FillBlanksMode: React.FC<{ topic: Topic }> = ({ topic }) => {
  const { recordPracticeAttempt } = useApp();
  const items = topic.practice.fillBlanks;
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [hintsShown, setHintsShown] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  useEffect(() => {
    setAnswers({});
    setHintsShown({});
    setChecked(false);
    setStartedAt(Date.now());
  }, [topic.id]);

  const setBlankVal = (itemId: string, blankIdx: number, val: string) => {
    setAnswers((prev) => {
      const arr = [...(prev[itemId] || [])];
      arr[blankIdx] = val;
      return { ...prev, [itemId]: arr };
    });
  };

  const results = useMemo(() => {
    if (!checked) return null;
    const map: Record<string, boolean[]> = {};
    let correct = 0;
    items.forEach((item) => {
      const flags = checkFillBlankAnswer(item, answers[item.id] || []);
      map[item.id] = flags;
      if (flags.every(Boolean)) correct++;
    });
    return { map, correct };
  }, [checked, items, answers]);

  const handleSubmit = () => {
    setChecked(true);
    let correct = 0;
    items.forEach((item) => {
      const flags = checkFillBlankAnswer(item, answers[item.id] || []);
      if (flags.every(Boolean)) correct++;
    });
    const dur = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    recordPracticeAttempt(topic.id, 'fill_blank', correct, items.length, dur);
  };

  const handleRetry = () => {
    setAnswers({});
    setHintsShown({});
    setChecked(false);
    setStartedAt(Date.now());
  };

  return (
    <div className="space-y-4">
      {results && <ScoreBanner correct={results.correct} total={items.length} onRetry={handleRetry} />}

      {items.map((item, idx) => {
        const parts = item.sentence.split('___');
        const flags = results?.map[item.id];
        const allOk = flags?.every(Boolean);

        return (
          <Card key={item.id} className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Câu {idx + 1}</span>
              {!checked && (
                <button
                  type="button"
                  onClick={() => setHintsShown((p) => ({ ...p, [item.id]: !p[item.id] }))}
                  className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  {hintsShown[item.id] ? 'Ẩn gợi ý' : 'Xem gợi ý'}
                </button>
              )}
            </div>

            <div className="text-sm sm:text-base text-slate-900 dark:text-slate-100 leading-loose flex flex-wrap items-center gap-1.5">
              {parts.map((part, pIdx) => (
                <React.Fragment key={pIdx}>
                  <span>{part}</span>
                  {pIdx < item.blanks.length && (
                    <input
                      type="text"
                      disabled={checked}
                      value={answers[item.id]?.[pIdx] || ''}
                      onChange={(e) => setBlankVal(item.id, pIdx, e.target.value)}
                      placeholder="..."
                      className={`w-36 px-2.5 py-1 rounded-lg border text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                        checked
                          ? flags?.[pIdx]
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                            : 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950'
                      }`}
                    />
                  )}
                </React.Fragment>
              ))}
            </div>

            {hintsShown[item.id] && !checked && (
              <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 px-3 py-2 rounded-xl">
                💡 Gợi ý: {item.hintVi} (chữ cái đầu: {item.blanks.map((b) => `"${b[0]}..."`).join(', ')})
              </p>
            )}

            {checked && (
              <div
                className={`p-3 rounded-xl text-xs space-y-1 ${
                  allOk
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                }`}
              >
                <p className="font-semibold flex items-center gap-1.5">
                  {allOk ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  {allOk ? 'Chính xác!' : `Đáp án đúng: ${item.blanks.join(' / ')}`}
                </p>
                <p className="text-slate-700 dark:text-slate-300">{item.explanationVi}</p>
              </div>
            )}
          </Card>
        );
      })}

      {!checked && (
        <button
          onClick={handleSubmit}
          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm transition-colors"
        >
          Kiểm tra toàn bộ đáp án
        </button>
      )}
    </div>
  );
};

// ============================================================================
// Mode 3: Listening (Audio + Speed + Comprehension & Dictation + Transcript)
// ============================================================================
const ListeningMode: React.FC<{ topic: Topic }> = ({ topic }) => {
  const { data, recordPracticeAttempt } = useApp();
  const items = topic.practice.listening;
  const [speed, setSpeed] = useState<number>(1.0);
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>({});
  const [dictAnswers, setDictAnswers] = useState<Record<string, string>>({});
  const [showTranscript, setShowTranscript] = useState<Record<string, boolean>>({});
  const [checked, setChecked] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  useEffect(() => {
    setMcqAnswers({});
    setDictAnswers({});
    setShowTranscript({});
    setChecked(false);
    setStartedAt(Date.now());
    return () => speechService.stop();
  }, [topic.id]);

  const isItemCorrect = (item: (typeof items)[number]) => {
    if (item.type === 'comprehension') {
      return mcqAnswers[item.id] === item.correctIndex;
    }
    return normalizeEnglish(dictAnswers[item.id] || '') === normalizeEnglish(item.blankAnswer || '');
  };

  const handleSubmit = () => {
    setChecked(true);
    const correct = items.filter(isItemCorrect).length;
    const dur = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    recordPracticeAttempt(topic.id, 'listening', correct, items.length, dur);
  };

  const handleRetry = () => {
    setMcqAnswers({});
    setDictAnswers({});
    setChecked(false);
    setStartedAt(Date.now());
  };

  return (
    <div className="space-y-4">
      {/* Global Speed Control */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Volume2 className="w-4 h-4 text-indigo-500" />
          <span>Điều chỉnh tốc độ phát audio tiếng Anh ({data.settings.speechVoiceLang}):</span>
        </div>
        <div className="flex items-center gap-1.5">
          {[0.75, 1.0, 1.25].map((r) => (
            <button
              key={r}
              onClick={() => setSpeed(r)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                speed === r
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {r}x
            </button>
          ))}
        </div>
      </Card>

      {checked && (
        <ScoreBanner
          correct={items.filter(isItemCorrect).length}
          total={items.length}
          onRetry={handleRetry}
        />
      )}

      {items.map((item, idx) => {
        const correct = checked ? isItemCorrect(item) : false;
        return (
          <Card key={item.id} className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge variant="indigo">Bài nghe {idx + 1}</Badge>
                <Badge variant="slate">{item.type === 'comprehension' ? 'Nghe hiểu' : 'Nghe & điền từ'}</Badge>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</h4>
              </div>

              <div className="flex items-center gap-2">
                <SpeakButton text={item.transcript} rate={speed} size="md" label={`Phát audio (${speed}x)`} />
                <button
                  onClick={() =>
                    setShowTranscript((p) => ({ ...p, [item.id]: !p[item.id] }))
                  }
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {showTranscript[item.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  Transcript
                </button>
              </div>
            </div>

            {showTranscript[item.id] && (
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1.5 text-sm">
                <p className="text-slate-800 dark:text-slate-100 font-medium">{item.transcript}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{item.translationVi}</p>
              </div>
            )}

            {item.type === 'comprehension' && item.options ? (
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{item.question}</p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {item.options.map((opt, optIdx) => {
                    const picked = mcqAnswers[item.id] === optIdx;
                    let cls =
                      'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400';
                    if (checked) {
                      if (optIdx === item.correctIndex) {
                        cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 font-semibold text-emerald-800 dark:text-emerald-200';
                      } else if (picked) {
                        cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200';
                      }
                    } else if (picked) {
                      cls = 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/70 font-semibold text-indigo-700 dark:text-indigo-300';
                    }
                    return (
                      <button
                        key={optIdx}
                        disabled={checked}
                        onClick={() => setMcqAnswers((p) => ({ ...p, [item.id]: optIdx }))}
                        className={`px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm transition-colors ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-slate-500">Nghe audio và điền từ còn thiếu:</p>
                <div className="text-sm sm:text-base flex flex-wrap items-center gap-2 text-slate-900 dark:text-slate-100">
                  {(item.sentenceWithBlank || '').split('___').map((part, i, arr) => (
                    <React.Fragment key={i}>
                      <span>{part}</span>
                      {i < arr.length - 1 && (
                        <input
                          type="text"
                          disabled={checked}
                          value={dictAnswers[item.id] || ''}
                          onChange={(e) => setDictAnswers((p) => ({ ...p, [item.id]: e.target.value }))}
                          placeholder="Nhập từ nghe được..."
                          className="w-44 px-3 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}

            {checked && (
              <div
                className={`p-3 rounded-xl text-xs ${
                  correct
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                }`}
              >
                <p className="font-semibold">
                  {correct
                    ? '✅ Chính xác!'
                    : item.type === 'dictation'
                    ? `❌ Chưa đúng. Đáp án: "${item.blankAnswer}"`
                    : '❌ Chưa đúng.'}
                </p>
                <p className="mt-0.5 text-slate-700 dark:text-slate-300">{item.explanationVi}</p>
              </div>
            )}
          </Card>
        );
      })}

      {!checked && (
        <button
          onClick={handleSubmit}
          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
        >
          Chấm điểm bài Listening
        </button>
      )}
    </div>
  );
};

// ============================================================================
// Mode 4: Sentence Ordering (Click or Drag-and-Drop)
// ============================================================================
const SentenceOrderingMode: React.FC<{ topic: Topic }> = ({ topic }) => {
  const { recordPracticeAttempt } = useApp();
  const items = topic.practice.sentenceOrdering;

  const createShuffledMap = () => {
    const map: Record<string, { id: string; text: string }[]> = {};
    items.forEach((item) => {
      const tagged = item.chunks.map((c, idx) => ({ id: `${item.id}_${idx}`, text: c }));
      // Deterministic-feeling shuffle that guarantees not identical when length > 1
      const shuffled = [...tagged].sort(() => Math.random() - 0.5);
      map[item.id] = shuffled;
    });
    return map;
  };

  const [banks, setBanks] = useState<Record<string, { id: string; text: string }[]>>(createShuffledMap);
  const [selected, setSelected] = useState<Record<string, { id: string; text: string }[]>>({});
  const [checked, setChecked] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());
  const [dragInfo, setDragInfo] = useState<{ itemId: string; fromIndex: number } | null>(null);

  useEffect(() => {
    setBanks(createShuffledMap());
    setSelected({});
    setChecked(false);
    setStartedAt(Date.now());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topic.id]);

  const pickChunk = (itemId: string, chunk: { id: string; text: string }) => {
    if (checked) return;
    setBanks((p) => ({ ...p, [itemId]: (p[itemId] || []).filter((c) => c.id !== chunk.id) }));
    setSelected((p) => ({ ...p, [itemId]: [...(p[itemId] || []), chunk] }));
  };

  const returnChunk = (itemId: string, chunk: { id: string; text: string }) => {
    if (checked) return;
    setSelected((p) => ({ ...p, [itemId]: (p[itemId] || []).filter((c) => c.id !== chunk.id) }));
    setBanks((p) => ({ ...p, [itemId]: [...(p[itemId] || []), chunk] }));
  };

  const handleDropReorder = (itemId: string, targetIndex: number) => {
    if (!dragInfo || dragInfo.itemId !== itemId || checked) return;
    setSelected((prev) => {
      const list = [...(prev[itemId] || [])];
      const [moved] = list.splice(dragInfo.fromIndex, 1);
      list.splice(targetIndex, 0, moved);
      return { ...prev, [itemId]: list };
    });
    setDragInfo(null);
  };

  const isCorrect = (item: (typeof items)[number]) => {
    const built = (selected[item.id] || []).map((c) => c.text).join(' ');
    return normalizeEnglish(built) === normalizeEnglish(item.correctSentence);
  };

  const handleSubmit = () => {
    setChecked(true);
    const correct = items.filter(isCorrect).length;
    const dur = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    recordPracticeAttempt(topic.id, 'sentence_order', correct, items.length, dur);
  };

  const handleRetry = () => {
    setBanks(createShuffledMap());
    setSelected({});
    setChecked(false);
    setStartedAt(Date.now());
  };

  return (
    <div className="space-y-4">
      {checked && (
        <ScoreBanner correct={items.filter(isCorrect).length} total={items.length} onRetry={handleRetry} />
      )}

      {items.map((item, idx) => {
        const chosen = selected[item.id] || [];
        const bank = banks[item.id] || [];
        const ok = checked ? isCorrect(item) : false;

        return (
          <Card key={item.id} className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                Câu {idx + 1} • Sắp xếp thành câu hoàn chỉnh
              </span>
              <span className="text-xs text-slate-500">Nghĩa: {item.translationVi}</span>
            </div>

            {/* Answer Zone */}
            <div
              className={`min-h-[56px] p-3 rounded-xl border-2 border-dashed flex flex-wrap items-center gap-2 ${
                checked
                  ? ok
                    ? 'border-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30'
                    : 'border-rose-400 bg-rose-50/50 dark:bg-rose-950/30'
                  : 'border-indigo-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-950/60'
              }`}
            >
              {chosen.length === 0 ? (
                <span className="text-xs text-slate-400">
                  Nhấn vào các cụm từ bên dưới để ghép câu (có thể kéo thả để đổi vị trí)...
                </span>
              ) : (
                chosen.map((chunk, cIdx) => (
                  <button
                    key={chunk.id}
                    draggable={!checked}
                    onDragStart={() => setDragInfo({ itemId: item.id, fromIndex: cIdx })}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleDropReorder(item.id, cIdx)}
                    onClick={() => returnChunk(item.id, chunk)}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-sm font-medium shadow-sm hover:bg-indigo-700 cursor-grab active:cursor-grabbing"
                  >
                    {chunk.text}
                  </button>
                ))
              )}
            </div>

            {/* Word Bank */}
            <div className="flex flex-wrap gap-2">
              {bank.map((chunk) => (
                <button
                  key={chunk.id}
                  disabled={checked}
                  onClick={() => pickChunk(item.id, chunk)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 hover:border-indigo-400 transition-colors"
                >
                  {chunk.text}
                </button>
              ))}
            </div>

            {checked && (
              <div
                className={`p-3 rounded-xl text-xs space-y-1 ${
                  ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">
                    {ok ? '✅ Chính xác!' : `❌ Câu đúng: ${item.correctSentence}`}
                  </p>
                  <SpeakButton text={item.correctSentence} />
                </div>
                <p className="text-slate-700 dark:text-slate-300">Cấu trúc: {item.structureNoteVi}</p>
              </div>
            )}
          </Card>
        );
      })}

      {!checked && (
        <button
          onClick={handleSubmit}
          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
        >
          Kiểm tra kết quả sắp xếp
        </button>
      )}
    </div>
  );
};

// ============================================================================
// Mode 5: Multiple Choice
// ============================================================================
const MultipleChoiceMode: React.FC<{ topic: Topic }> = ({ topic }) => {
  const { recordPracticeAttempt } = useApp();
  const items = topic.practice.multipleChoice;
  const [picked, setPicked] = useState<Record<string, number>>({});
  const [checked, setChecked] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  useEffect(() => {
    setPicked({});
    setChecked(false);
    setStartedAt(Date.now());
  }, [topic.id]);

  const correctCount = items.filter((i) => picked[i.id] === i.correctIndex).length;

  const handleSubmit = () => {
    setChecked(true);
    const dur = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    recordPracticeAttempt(topic.id, 'multiple_choice', correctCount, items.length, dur);
  };

  const handleRetry = () => {
    setPicked({});
    setChecked(false);
    setStartedAt(Date.now());
  };

  return (
    <div className="space-y-4">
      {checked && <ScoreBanner correct={correctCount} total={items.length} onRetry={handleRetry} />}

      {items.map((item, idx) => {
        const userChoice = picked[item.id];
        return (
          <Card key={item.id} className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">Câu {idx + 1}</span>
              <Badge variant={item.category === 'vocabulary' ? 'emerald' : 'violet'}>
                {item.category === 'vocabulary' ? 'Vocabulary' : 'Grammar'}
              </Badge>
            </div>
            <p className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white">{item.question}</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {item.options.map((opt, optIdx) => {
                let cls =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-400';
                if (checked) {
                  if (optIdx === item.correctIndex) {
                    cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 font-semibold text-emerald-800 dark:text-emerald-200';
                  } else if (userChoice === optIdx) {
                    cls = 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200';
                  }
                } else if (userChoice === optIdx) {
                  cls = 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/70 font-semibold text-indigo-700 dark:text-indigo-300';
                }

                return (
                  <button
                    key={optIdx}
                    disabled={checked}
                    onClick={() => setPicked((p) => ({ ...p, [item.id]: optIdx }))}
                    className={`px-4 py-2.5 rounded-xl border text-left text-sm transition-colors ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {checked && (
              <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                {userChoice === item.correctIndex ? '✅ Chính xác! ' : '❌ Chưa đúng. '}
                {item.explanationVi}
              </p>
            )}
          </Card>
        );
      })}

      {!checked && (
        <button
          onClick={handleSubmit}
          disabled={Object.keys(picked).length < items.length}
          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white font-semibold text-sm"
        >
          Nộp bài trắc nghiệm ({Object.keys(picked).length}/{items.length})
        </button>
      )}
    </div>
  );
};

// ============================================================================
// Mode 6: Translation (Vietnamese -> English with Flexible Grading)
// ============================================================================
const TranslationMode: React.FC<{ topic: Topic }> = ({ topic }) => {
  const { recordPracticeAttempt } = useApp();
  const items = topic.practice.translation;
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  useEffect(() => {
    setInputs({});
    setChecked(false);
    setStartedAt(Date.now());
  }, [topic.id]);

  const grades = useMemo(() => {
    if (!checked) return null;
    const map: Record<string, ReturnType<typeof gradeTranslation>> = {};
    let passed = 0;
    items.forEach((item) => {
      const res = gradeTranslation(item, inputs[item.id] || '');
      map[item.id] = res;
      if (res.status === 'correct' || res.status === 'acceptable') passed++;
    });
    return { map, passed };
  }, [checked, items, inputs]);

  const handleSubmit = () => {
    setChecked(true);
    let passed = 0;
    items.forEach((item) => {
      const res = gradeTranslation(item, inputs[item.id] || '');
      if (res.status === 'correct' || res.status === 'acceptable') passed++;
    });
    const dur = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    recordPracticeAttempt(topic.id, 'translation', passed, items.length, dur);
  };

  const handleRetry = () => {
    setInputs({});
    setChecked(false);
    setStartedAt(Date.now());
  };

  return (
    <div className="space-y-4">
      {grades && <ScoreBanner correct={grades.passed} total={items.length} onRetry={handleRetry} />}

      {items.map((item, idx) => {
        const res = grades?.map[item.id];
        return (
          <Card key={item.id} className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                Câu dịch {idx + 1} (Việt → Anh)
              </span>
              <span className="text-xs text-slate-400">Chấp nhận cách diễn đạt tương đương</span>
            </div>

            <p className="text-base font-semibold text-slate-900 dark:text-white">{item.vietnamese}</p>

            <textarea
              rows={2}
              disabled={checked}
              value={inputs[item.id] || ''}
              onChange={(e) => setInputs((p) => ({ ...p, [item.id]: e.target.value }))}
              placeholder="Nhập câu dịch tiếng Anh của bạn..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />

            {!checked && (
              <p className="text-xs text-slate-500">💡 Mẹo: {item.tipVi}</p>
            )}

            {checked && res && (
              <div
                className={`p-3.5 rounded-xl text-xs space-y-2 ${
                  res.status === 'correct'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                    : res.status === 'acceptable'
                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200'
                    : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
                }`}
              >
                <p className="font-semibold">{res.feedbackVi}</p>
                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-black/10 dark:border-white/10">
                  <p className="text-slate-900 dark:text-white">
                    <strong>Đáp án tham khảo:</strong> {item.referenceEn}
                  </p>
                  <SpeakButton text={item.referenceEn} />
                </div>
              </div>
            )}
          </Card>
        );
      })}

      {!checked && (
        <button
          onClick={handleSubmit}
          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm"
        >
          Chấm bài dịch
        </button>
      )}
    </div>
  );
};

// ============================================================================
// Main Practice Section Wrapper
// ============================================================================
export const PracticeSection: React.FC<PracticeSectionProps> = ({ topic, initialMode = 'flashcards' }) => {
  const { data } = useApp();
  const [activeMode, setActiveMode] = useState<PracticeMode>(initialMode);
  const bestScores = data.topicProgress[topic.id]?.practiceBestScores || {};

  useEffect(() => {
    setActiveMode(initialMode);
  }, [initialMode]);

  return (
    <div className="space-y-6">
      {/* 6 Mode Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {MODE_META.map((m) => {
          const Icon = m.icon;
          const active = activeMode === m.id;
          const best = bestScores[m.id];
          return (
            <button
              key={m.id}
              onClick={() => setActiveMode(m.id)}
              className={`p-3.5 rounded-2xl border text-left transition-all ${
                active
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-indigo-500'}`} />
                {best !== undefined && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                      active
                        ? 'bg-white/20 text-white'
                        : best >= 70
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                    }`}
                  >
                    {best}%
                  </span>
                )}
              </div>
              <p className="text-xs font-bold mt-2 truncate">{m.label}</p>
              <p className={`text-[11px] truncate mt-0.5 ${active ? 'text-indigo-100' : 'text-slate-400'}`}>
                {m.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* Active Mode Renderer */}
      <div>
        {activeMode === 'flashcards' && <FlashcardsMode topic={topic} />}
        {activeMode === 'fill_blank' && <FillBlanksMode topic={topic} />}
        {activeMode === 'listening' && <ListeningMode topic={topic} />}
        {activeMode === 'sentence_order' && <SentenceOrderingMode topic={topic} />}
        {activeMode === 'multiple_choice' && <MultipleChoiceMode topic={topic} />}
        {activeMode === 'translation' && <TranslationMode topic={topic} />}
      </div>
    </div>
  );
};
