import React, { useEffect, useState } from 'react';
import {
  Shuffle,
  RotateCcw,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Topic, VocabularyItem } from '../../types';
import { useApp } from '../../context/AppContext';
import { Badge, Card, ProgressBar, SpeakButton } from '../ui/CommonUI';

interface FlashcardsModeProps {
  topic: Topic;
}

export const FlashcardsMode: React.FC<FlashcardsModeProps> = ({ topic }) => {
  const { toggleVocabMastered, recordPracticeAttempt, notify } = useApp();
  const [cards, setCards] = useState<VocabularyItem[]>(() => [...topic.vocabulary]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [finished, setFinished] = useState(false);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  useEffect(() => {
    setCards([...topic.vocabulary]);
    setIndex(0);
    setFlipped(false);
    setKnownIds([]);
    setReviewIds([]);
    setFinished(false);
    setStartedAt(Date.now());
  }, [topic]);

  const current = cards[index];

  const handleShuffle = () => {
    const shuffled = [...cards].sort(() => Math.random() - 0.5);
    setCards(shuffled);
    setIndex(0);
    setFlipped(false);
    setKnownIds([]);
    setReviewIds([]);
    setFinished(false);
    setStartedAt(Date.now());
    notify('Đã trộn ngẫu nhiên bộ Flashcards!', 'info');
  };

  const handleRestart = () => {
    setIndex(0);
    setFlipped(false);
    setKnownIds([]);
    setReviewIds([]);
    setFinished(false);
    setStartedAt(Date.now());
  };

  const handleMark = (known: boolean) => {
    if (!current) return;
    toggleVocabMastered(topic.id, current.id, known);

    const nextKnown = known
      ? Array.from(new Set([...knownIds, current.id]))
      : knownIds.filter((id) => id !== current.id);
    const nextReview = !known
      ? Array.from(new Set([...reviewIds, current.id]))
      : reviewIds.filter((id) => id !== current.id);

    setKnownIds(nextKnown);
    setReviewIds(nextReview);

    if (index + 1 >= cards.length) {
      const duration = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
      recordPracticeAttempt(topic.id, 'flashcards', nextKnown.length, cards.length, duration, nextReview);
      setFinished(true);
    } else {
      setFlipped(false);
      setIndex((i) => i + 1);
    }
  };

  if (finished) {
    const score = Math.round((knownIds.length / Math.max(1, cards.length)) * 100);
    return (
      <Card className="p-8 text-center max-w-xl mx-auto space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
          <Sparkles className="w-7 h-7" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">Hoàn thành vòng Flashcards!</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Bạn đã nhớ <strong>{knownIds.length}/{cards.length}</strong> từ ({score}%).
            {reviewIds.length > 0 && ` ${reviewIds.length} từ chưa thuộc đã tự động đưa vào Smart Review.`}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
          <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40">
            <p className="text-xs text-emerald-700 dark:text-emerald-300">Already Know</p>
            <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{knownIds.length}</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40">
            <p className="text-xs text-amber-700 dark:text-amber-300">Need to Review</p>
            <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{reviewIds.length}</p>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            onClick={handleRestart}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Ôn lại từ đầu
          </button>
          <button
            onClick={handleShuffle}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Shuffle className="w-4 h-4" /> Trộn thẻ & học lại
          </button>
        </div>
      </Card>
    );
  }

  if (!current) return null;

  const progressPct = Math.round(((index + 1) / cards.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
          <span>
            Thẻ {index + 1} / {cards.length}
          </span>
          <Badge variant="emerald">Đã thuộc: {knownIds.length}</Badge>
          <Badge variant="amber">Cần ôn: {reviewIds.length}</Badge>
        </div>

        <button
          onClick={handleShuffle}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          <Shuffle className="w-3.5 h-3.5" /> Trộn ngẫu nhiên
        </button>
      </div>

      <ProgressBar value={progressPct} size="sm" />

      {/* 3D Flip Card */}
      <div
        className="perspective-1000 cursor-pointer select-none"
        onClick={() => setFlipped((f) => !f)}
      >
        <div
          className={`relative w-full min-h-[290px] transition-transform duration-500 transform-style-3d ${
            flipped ? 'rotate-y-180' : ''
          }`}
        >
          {/* Front */}
          <div className="absolute inset-0 backface-hidden bg-white dark:bg-slate-900 border-2 border-indigo-100 dark:border-slate-800 rounded-3xl shadow-card p-8 flex flex-col items-center justify-center text-center">
            <Badge variant="indigo" className="mb-4">
              {current.groupName} • {current.partOfSpeech}
            </Badge>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {current.word}
            </h3>
            <p className="text-sm font-mono text-slate-500 dark:text-slate-400 mt-2">{current.ipa}</p>
            <div className="mt-5" onClick={(e) => e.stopPropagation()}>
              <SpeakButton text={current.word} size="md" label="Nghe phát âm" />
            </div>
            <p className="text-xs text-slate-400 mt-6">Nhấn vào thẻ để lật xem nghĩa & ví dụ</p>
          </div>

          {/* Back */}
          <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-indigo-50/80 to-white dark:from-slate-900 dark:to-slate-900 border-2 border-indigo-300 dark:border-indigo-700 rounded-3xl shadow-card p-7 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-lg font-bold text-slate-900 dark:text-white">{current.word}</p>
                  <p className="text-base font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
                    {current.meaningVi}
                  </p>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <SpeakButton text={current.exampleEn} label="Nghe ví dụ" />
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">{current.definitionEn}</p>

              <div className="mt-4 p-3.5 rounded-xl bg-white/90 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">“{current.exampleEn}”</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{current.exampleVi}</p>
              </div>
            </div>

            {current.collocations.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-3">
                {current.collocations.map((c) => (
                  <span
                    key={c}
                    className="px-2 py-0.5 rounded-md bg-indigo-100/80 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-xs"
                  >
                    {c}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setFlipped(false);
              setIndex((i) => Math.max(0, i - 1));
            }}
            disabled={index === 0}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Thẻ trước"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            onClick={() => {
              setFlipped(false);
              setIndex((i) => Math.min(cards.length - 1, i + 1));
            }}
            disabled={index === cards.length - 1}
            className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Thẻ sau"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => handleMark(false)}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" /> Need to Review
          </button>
          <button
            onClick={() => handleMark(true)}
            className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors"
          >
            <CheckCircle2 className="w-4 h-4" /> Already Know
          </button>
        </div>
      </div>
    </div>
  );
};
