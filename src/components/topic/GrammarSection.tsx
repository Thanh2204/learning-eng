import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Bookmark,
  Lightbulb,
  BookOpen,
} from 'lucide-react';
import { GrammarPoint, Topic } from '../../types';
import { useApp } from '../../context/AppContext';
import { Badge, Card, SpeakButton } from '../ui/CommonUI';

interface GrammarSectionProps {
  topic: Topic;
}

const GrammarPointCard: React.FC<{ topic: Topic; grammar: GrammarPoint }> = ({ topic, grammar }) => {
  const { data, markGrammarCompleted, toggleBookmark, isBookmarked } = useApp();
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const isCompleted = Boolean(data.topicProgress[topic.id]?.grammarCompletedIds.includes(grammar.id));
  const bookmarked = isBookmarked('grammar', grammar.id);

  const handleSubmitMiniQuiz = () => {
    setSubmitted(true);
    const correctCount = grammar.miniExercises.filter(
      (ex) => selectedAnswers[ex.id] === ex.correctIndex
    ).length;
    if (correctCount === grammar.miniExercises.length) {
      markGrammarCompleted(topic.id, grammar.id);
    }
  };

  return (
    <Card className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{grammar.title}</h3>
            {isCompleted && <Badge variant="emerald">Đã hoàn thành</Badge>}
          </div>
          <div className="mt-2.5 px-4 py-2.5 rounded-xl bg-indigo-50/90 dark:bg-indigo-950/60 border border-indigo-200/70 dark:border-indigo-800/60 font-mono text-xs sm:text-sm text-indigo-800 dark:text-indigo-200 font-semibold">
            {grammar.formula}
          </div>
        </div>

        <button
          onClick={() =>
            toggleBookmark({
              itemType: 'grammar',
              itemId: grammar.id,
              topicId: topic.id,
              title: grammar.title,
              subtitle: grammar.formula,
            })
          }
          className={`p-2 rounded-xl transition-colors shrink-0 ${
            bookmarked
              ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
              : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Lưu điểm ngữ pháp này"
        >
          <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Usage & When to use */}
      <div className="grid md:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1.5">
            <BookOpen className="w-3.5 h-3.5 text-indigo-500" /> Cách sử dụng
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{grammar.usageVi}</p>
        </div>
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1.5">
            <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Khi nào nên dùng
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{grammar.whenToUseVi}</p>
        </div>
      </div>

      {/* Examples */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Ví dụ ứng dụng</h4>
        {grammar.examples.map((ex, idx) => (
          <div
            key={idx}
            className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950/50 space-y-1.5"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-slate-900 dark:text-white">{ex.en}</p>
              <SpeakButton text={ex.en} />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">{ex.vi}</p>
            <p className="text-xs text-indigo-600 dark:text-indigo-400">💡 {ex.explanationVi}</p>
          </div>
        ))}
      </div>

      {/* Common Mistakes */}
      {grammar.commonMistakes.length > 0 && (
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-rose-500 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" /> Lỗi thường gặp cần tránh
          </h4>
          {grammar.commonMistakes.map((m, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-rose-50/60 dark:bg-rose-950/25 border border-rose-200/70 dark:border-rose-900/50 space-y-1.5 text-sm"
            >
              <p className="text-rose-700 dark:text-rose-300 flex items-center gap-2">
                <XCircle className="w-4 h-4 shrink-0" />
                <span className="line-through">{m.wrong}</span>
              </p>
              <p className="text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{m.right}</span>
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 pl-6">{m.reasonVi}</p>
            </div>
          ))}
        </div>
      )}

      {/* Mini Applied Exercises */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">Bài tập áp dụng nhanh</h4>
          {submitted && (
            <button
              onClick={() => {
                setSubmitted(false);
                setSelectedAnswers({});
              }}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Làm lại
            </button>
          )}
        </div>

        {grammar.miniExercises.map((ex, qIdx) => {
          const picked = selectedAnswers[ex.id];
          return (
            <div key={ex.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 space-y-3">
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                {qIdx + 1}. {ex.question}
              </p>
              <div className="grid sm:grid-cols-2 gap-2">
                {ex.options.map((opt, optIdx) => {
                  const isPicked = picked === optIdx;
                  const isCorrect = optIdx === ex.correctIndex;
                  let btnStyle =
                    'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-indigo-400';
                  if (submitted) {
                    if (isCorrect) {
                      btnStyle =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-semibold';
                    } else if (isPicked && !isCorrect) {
                      btnStyle =
                        'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-200';
                    }
                  } else if (isPicked) {
                    btnStyle =
                      'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-semibold';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() => setSelectedAnswers((prev) => ({ ...prev, [ex.id]: optIdx }))}
                      className={`px-3.5 py-2.5 rounded-xl border text-left text-xs sm:text-sm transition-colors ${btnStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {submitted && (
                <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                  {picked === ex.correctIndex ? '✅ Chính xác! ' : '❌ Chưa đúng. '}
                  {ex.explanationVi}
                </p>
              )}
            </div>
          );
        })}

        {!submitted && (
          <button
            onClick={handleSubmitMiniQuiz}
            disabled={Object.keys(selectedAnswers).length < grammar.miniExercises.length}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-sm font-semibold transition-colors"
          >
            Kiểm tra đáp án & Hoàn thành
          </button>
        )}
      </div>
    </Card>
  );
};

export const GrammarSection: React.FC<GrammarSectionProps> = ({ topic }) => {
  return (
    <div className="space-y-6">
      {topic.grammar.map((g) => (
        <GrammarPointCard key={g.id} topic={topic} grammar={g} />
      ))}
    </div>
  );
};
