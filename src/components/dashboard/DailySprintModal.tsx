import React, { useMemo, useState } from 'react';
import { X, Zap, CheckCircle2, XCircle, ArrowRight, Trophy, RotateCcw } from 'lucide-react';
import { ALL_TOPICS, ALL_VOCAB } from '../../data';
import { useApp } from '../../context/AppContext';
import { Badge, ProgressBar, SpeakButton } from '../ui/CommonUI';

interface SprintQuestion {
  id: string;
  kind: 'vocab_meaning' | 'listening_match' | 'context_mcq';
  badgeLabel: string;
  prompt: string;
  audioText?: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildDailySprintQuestions(dueVocabIds: string[]): SprintQuestion[] {
  const questions: SprintQuestion[] = [];

  // Pick 3 vocab items (prioritizing due review vocab, falling back to random)
  const duePool = ALL_VOCAB.filter((v) => dueVocabIds.includes(v.id));
  const otherPool = shuffle(ALL_VOCAB.filter((v) => !dueVocabIds.includes(v.id)));
  const chosenVocab = [...shuffle(duePool), ...otherPool].slice(0, 3);

  chosenVocab.forEach((v, idx) => {
    const distractors = shuffle(
      ALL_VOCAB.filter((o) => o.id !== v.id && o.meaningVi !== v.meaningVi)
    )
      .slice(0, 3)
      .map((o) => o.meaningVi);
    const allOpts = shuffle([v.meaningVi, ...distractors]);
    questions.push({
      id: `sp_v_${idx}_${v.id}`,
      kind: 'vocab_meaning',
      badgeLabel: idx === 0 && duePool.length > 0 ? 'SRS Ôn tập' : 'Từ vựng nhanh',
      prompt: `Nghĩa chính xác của "${v.word}" (${v.partOfSpeech}) là gì?`,
      audioText: v.word,
      options: allOpts,
      correctIndex: allOpts.indexOf(v.meaningVi),
      explanationVi: `${v.word} ${v.ipa}: ${v.meaningVi}. Ví dụ: "${v.exampleEn}"`,
    });
  });

  // Pick 1 Listening Example question
  const examplePool = shuffle(ALL_TOPICS.flatMap((t) => t.examples));
  if (examplePool.length >= 4) {
    const target = examplePool[0];
    const distractors = examplePool.slice(1, 4).map((e) => e.translationVi);
    const allOpts = shuffle([target.translationVi, ...distractors]);
    questions.push({
      id: `sp_l_${target.id}`,
      kind: 'listening_match',
      badgeLabel: 'Nghe phản xạ',
      prompt: 'Bấm nghe câu tiếng Anh dưới đây và chọn nghĩa tiếng Việt tương ứng:',
      audioText: target.sentenceEn,
      options: allOpts,
      correctIndex: allOpts.indexOf(target.translationVi),
      explanationVi: `Câu gốc: "${target.sentenceEn}" → ${target.translationVi}`,
    });
  }

  // Pick 1 Grammar / Context MCQ
  const mcqPool = shuffle(ALL_TOPICS.flatMap((t) => t.practice.multipleChoice));
  if (mcqPool.length > 0) {
    const q = mcqPool[0];
    questions.push({
      id: `sp_m_${q.id}`,
      kind: 'context_mcq',
      badgeLabel: q.category === 'grammar' ? 'Ngữ pháp ứng dụng' : 'Từ vựng ngữ cảnh',
      prompt: q.question,
      options: q.options,
      correctIndex: q.correctIndex,
      explanationVi: q.explanationVi,
    });
  }

  return questions.slice(0, 5);
}

interface DailySprintModalProps {
  open: boolean;
  onClose: () => void;
}

export const DailySprintModal: React.FC<DailySprintModalProps> = ({ open, onClose }) => {
  const { dueReviewVocab, logQuickStudyActivity, notify } = useApp();
  const [seed, setSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  const questions = useMemo(
    () => buildDailySprintQuestions(dueReviewVocab.map((d) => d.vocab.id)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, seed]
  );

  if (!open) return null;

  const current = questions[index];
  const progressPct = Math.round(((finished ? questions.length : index) / Math.max(1, questions.length)) * 100);

  const handleSelect = (optIdx: number) => {
    if (selected !== null) return;
    setSelected(optIdx);
    if (optIdx === current.correctIndex) {
      setCorrectCount((c) => c + 1);
    }
  };

  const handleNext = () => {
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setSelected(null);
    } else {
      setFinished(true);
      logQuickStudyActivity(5, 3, 1);
      notify('Hoàn thành Daily 5-Min Sprint! Streak hôm nay đã được giữ vững.', 'success');
    }
  };

  const handleRestart = () => {
    setSeed((s) => s + 1);
    setIndex(0);
    setSelected(null);
    setCorrectCount(0);
    setFinished(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 fill-current" />
            <div>
              <h3 className="text-base font-extrabold leading-tight">Daily 5-Min Sprint</h3>
              <p className="text-[11px] text-amber-100">
                5 câu luyện phản xạ nhanh giúp duy trì Streak mỗi ngày
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{finished ? 'Hoàn thành' : `Câu ${index + 1} / ${questions.length}`}</span>
              <span>Đúng: {correctCount}</span>
            </div>
            <ProgressBar value={progressPct} color="amber" size="sm" />
          </div>

          {finished ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-500 flex items-center justify-center mx-auto">
                <Trophy className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-xl font-extrabold text-slate-900 dark:text-white">
                  Xuất sắc! Bạn đúng {correctCount}/{questions.length} câu
                </h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Hệ thống đã cộng <strong>+5 phút học</strong>, <strong>+3 từ ôn tập</strong> và bảo vệ chuỗi Streak hôm nay của bạn.
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Làm thêm 5 câu mới
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                >
                  Quay về Dashboard
                </button>
              </div>
            </div>
          ) : current ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="amber">{current.badgeLabel}</Badge>
                {current.audioText && (
                  <SpeakButton text={current.audioText} label="Nghe phát âm" />
                )}
              </div>

              <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                {current.prompt}
              </h4>

              <div className="space-y-2">
                {current.options.map((opt, i) => {
                  const isChosen = selected === i;
                  const isCorrect = i === current.correctIndex;
                  let cls =
                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-indigo-400 text-slate-800 dark:text-slate-100';
                  if (selected !== null) {
                    if (isCorrect) {
                      cls =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200';
                    } else if (isChosen) {
                      cls =
                        'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-200';
                    } else {
                      cls = 'border-slate-200 dark:border-slate-800 opacity-50';
                    }
                  }

                  return (
                    <button
                      key={i}
                      type="button"
                      disabled={selected !== null}
                      onClick={() => handleSelect(i)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors flex items-center justify-between gap-2 ${cls}`}
                    >
                      <span>{opt}</span>
                      {selected !== null && isCorrect && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      )}
                      {selected !== null && isChosen && !isCorrect && (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {selected !== null && (
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  <strong>Giải thích:</strong> {current.explanationVi}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={selected === null}
                  onClick={handleNext}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  {index + 1 < questions.length ? 'Câu tiếp theo' : 'Hoàn thành Sprint'}{' '}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};
