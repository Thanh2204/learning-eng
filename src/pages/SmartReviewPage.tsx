import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { SrsRating } from '../types';
import { ALL_TOPICS } from '../data';
import { useApp } from '../context/AppContext';
import { getNextIntervalLabel } from '../services/srsEngine';
import { Badge, Card, EmptyState, SpeakButton } from '../components/ui/CommonUI';

export const SmartReviewPage: React.FC = () => {
  const { dueReviewVocab, difficultVocab, rateVocabSrs, notify } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'daily' | 'difficult'>('daily');
  const [revealed, setRevealed] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);

  const activeQueue = tab === 'daily' ? dueReviewVocab : difficultVocab;
  const current = activeQueue[0];

  const handleRate = (rating: SrsRating) => {
    if (!current) return;
    rateVocabSrs(current.vocab.topicId, current.vocab.id, rating);
    setRevealed(false);
    setSessionReviewed((c) => c + 1);
    if (rating === 'again') {
      notify('Từ này sẽ xuất hiện lại sớm để bạn ghi nhớ chắc hơn.', 'warning');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-amber-500" />
            Smart Review (Spaced Repetition)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Ôn tập thông minh theo thuật toán SM-2: tự động lặp lại từ chưa thuộc đúng thời điểm sắp quên và ưu tiên các từ hay sai.
          </p>
        </div>

        <div className="flex items-center gap-2 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
          <button
            onClick={() => {
              setTab('daily');
              setRevealed(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'daily'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Daily Review ({dueReviewVocab.length})
          </button>
          <button
            onClick={() => {
              setTab('difficult');
              setRevealed(false);
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              tab === 'difficult'
                ? 'bg-amber-500 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            My Difficult Words ({difficultVocab.length})
          </button>
        </div>
      </div>

      {/* Review Session Card */}
      {!current ? (
        <EmptyState
          icon={<CheckCircle2 className="w-6 h-6 text-emerald-500" />}
          title={
            sessionReviewed > 0
              ? `Xuất sắc! Bạn vừa ôn xong ${sessionReviewed} từ hôm nay.`
              : tab === 'daily'
              ? 'Chưa có từ nào đến hạn ôn tập hôm nay'
              : 'Chưa có từ khó nào trong danh sách'
          }
          description="Mỗi khi bạn đánh dấu 'Chưa thuộc / Need to Review' trong Vocabulary hoặc Flashcards, từ đó sẽ tự động được đưa vào hàng đợi Smart Review."
          action={
            <button
              onClick={() => navigate('/roadmap')}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2"
            >
              <BookOpen className="w-4 h-4" /> Học thêm từ mới trong Roadmap <ArrowRight className="w-4 h-4" />
            </button>
          }
        />
      ) : (
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Còn lại trong hàng đợi: <strong>{activeQueue.length}</strong> từ</span>
            <span>Đã ôn phiên này: <strong>{sessionReviewed}</strong> lượt</span>
          </div>

          <Card className="p-8 text-center space-y-5">
            <div className="flex items-center justify-center gap-2">
              <Badge variant="indigo">
                {ALL_TOPICS.find((t) => t.id === current.vocab.topicId)?.title || 'Topic'}
              </Badge>
              <Badge variant="slate">{current.vocab.partOfSpeech}</Badge>
              {current.srs.lapseCount > 0 && (
                <Badge variant="amber">
                  <AlertTriangle className="w-3 h-3" /> Sai {current.srs.lapseCount} lần
                </Badge>
              )}
            </div>

            <div>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                {current.vocab.word}
              </h2>
              <p className="text-sm font-mono text-slate-500 mt-1.5">{current.vocab.ipa}</p>
            </div>

            <div className="flex justify-center">
              <SpeakButton text={current.vocab.word} size="md" label="Nghe phát âm" />
            </div>

            {!revealed ? (
              <div className="pt-4">
                <button
                  onClick={() => setRevealed(true)}
                  className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm"
                >
                  Hiển thị nghĩa & ví dụ
                </button>
              </div>
            ) : (
              <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4 text-left">
                <div className="text-center">
                  <p className="text-lg font-bold text-indigo-600 dark:text-indigo-400">
                    {current.vocab.meaningVi}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">{current.vocab.definitionEn}</p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      “{current.vocab.exampleEn}”
                    </p>
                    <SpeakButton text={current.vocab.exampleEn} />
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{current.vocab.exampleVi}</p>
                </div>

                <div className="pt-2">
                  <p className="text-xs text-center font-semibold text-slate-500 mb-3">
                    Đánh giá mức độ ghi nhớ của bạn:
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {(
                      [
                        { rating: 'again', label: 'Again', sub: 'Quên hoàn toàn', cls: 'bg-rose-600 hover:bg-rose-700 text-white' },
                        { rating: 'hard', label: 'Hard', sub: 'Nhớ mơ hồ', cls: 'bg-amber-500 hover:bg-amber-600 text-white' },
                        { rating: 'good', label: 'Good', sub: 'Nhớ tốt', cls: 'bg-indigo-600 hover:bg-indigo-700 text-white' },
                        { rating: 'easy', label: 'Easy', sub: 'Rất dễ nhớ', cls: 'bg-emerald-600 hover:bg-emerald-700 text-white' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.rating}
                        onClick={() => handleRate(btn.rating)}
                        className={`py-2.5 px-3 rounded-xl font-semibold text-xs flex flex-col items-center gap-0.5 transition-colors ${btn.cls}`}
                      >
                        <span className="text-sm">{btn.label}</span>
                        <span className="text-[10px] opacity-90">
                          {getNextIntervalLabel(current.srs, btn.rating)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Full Difficult Words List Table */}
      {difficultVocab.length > 0 && (
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-amber-500" />
            Danh sách My Difficult Words ({difficultVocab.length})
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {difficultVocab.map(({ vocab, srs }) => (
              <div
                key={vocab.id}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700 flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{vocab.word}</p>
                  <p className="text-xs text-slate-500 truncate">{vocab.meaningVi}</p>
                  <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1">
                    Ease: {srs.easeFactor} • Lapses: {srs.lapseCount}
                  </p>
                </div>
                <SpeakButton text={vocab.word} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
