import React, { useMemo, useState } from 'react';
import {
  Heart,
  RotateCcw,
  CheckCircle2,
  NotebookPen,
  Bookmark,
  Filter,
  Search,
  BookMarked,
} from 'lucide-react';
import { Topic } from '../../types';
import { useApp } from '../../context/AppContext';
import { Badge, Card, SpeakButton } from '../ui/CommonUI';

interface VocabularySectionProps {
  topic: Topic;
}

export const VocabularySection: React.FC<VocabularySectionProps> = ({ topic }) => {
  const {
    data,
    toggleVocabMastered,
    toggleVocabFavorite,
    toggleVocabNeedReview,
    saveVocabToNotebook,
    toggleBookmark,
    isBookmarked,
  } = useApp();

  const [selectedGroup, setSelectedGroup] = useState<string>('all');
  const [filterMode, setFilterMode] = useState<'all' | 'favorite' | 'review' | 'mastered'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const groups = useMemo(
    () => Array.from(new Set(topic.vocabulary.map((v) => v.groupName))),
    [topic.vocabulary]
  );

  const filteredVocab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return topic.vocabulary.filter((v) => {
      if (selectedGroup !== 'all' && v.groupName !== selectedGroup) return false;
      if (
        q &&
        !v.word.toLowerCase().includes(q) &&
        !v.meaningVi.toLowerCase().includes(q) &&
        !(v.sourceTag || '').toLowerCase().includes(q)
      ) {
        return false;
      }
      const srs = data.vocabSrs[v.id];
      const isMastered = data.topicProgress[topic.id]?.vocabMasteredIds.includes(v.id);
      if (filterMode === 'favorite') return Boolean(srs?.isFavorite);
      if (filterMode === 'review') return Boolean(srs?.needReview);
      if (filterMode === 'mastered') return Boolean(isMastered);
      return true;
    });
  }, [topic, selectedGroup, filterMode, searchQuery, data.vocabSrs, data.topicProgress]);

  const masteredCount = data.topicProgress[topic.id]?.vocabMasteredIds.length || 0;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <Card className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedGroup('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              selectedGroup === 'all'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            Tất cả nhóm ({topic.vocabulary.length})
          </button>
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => setSelectedGroup(g)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                selectedGroup === g
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Lọc từ..."
              className="w-36 sm:w-44 pl-8 pr-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as typeof filterMode)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="mastered">Đã thuộc ({masteredCount})</option>
            <option value="review">Chưa thuộc / Cần ôn</option>
            <option value="favorite">Từ yêu thích</option>
          </select>
        </div>
      </Card>

      {/* Vocab Cards */}
      {filteredVocab.length === 0 ? (
        <Card className="p-8 text-center text-sm text-slate-500">
          Không có từ vựng nào khớp bộ lọc hiện tại.
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filteredVocab.map((v) => {
            const srs = data.vocabSrs[v.id];
            const isMastered = Boolean(data.topicProgress[topic.id]?.vocabMasteredIds.includes(v.id));
            const isFav = Boolean(srs?.isFavorite);
            const needReview = Boolean(srs?.needReview);
            const bookmarked = isBookmarked('vocab', v.id);

            return (
              <Card
                key={v.id}
                className={`p-5 flex flex-col justify-between transition-all ${
                  isMastered
                    ? 'border-emerald-200 dark:border-emerald-800/70'
                    : needReview
                    ? 'border-amber-200 dark:border-amber-800/70'
                    : ''
                }`}
              >
                <div>
                  {/* Header */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{v.word}</h3>
                        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">{v.ipa}</span>
                        <Badge variant="indigo">{v.partOfSpeech}</Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <p className="text-xs text-slate-400">{v.groupName}</p>
                        {v.sourceTag && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-[10px] font-semibold border border-rose-200/60 dark:border-rose-800/50">
                            <BookMarked className="w-3 h-3" /> {v.sourceTag}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <SpeakButton text={v.word} />
                      <button
                        onClick={() => toggleVocabFavorite(topic.id, v.id)}
                        title="Đánh dấu yêu thích"
                        className={`p-1.5 rounded-lg transition-colors ${
                          isFav
                            ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/50'
                            : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Heart className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        onClick={() =>
                          toggleBookmark({
                            itemType: 'vocab',
                            itemId: v.id,
                            topicId: topic.id,
                            title: v.word,
                            subtitle: v.meaningVi,
                          })
                        }
                        title="Bookmark"
                        className={`p-1.5 rounded-lg transition-colors ${
                          bookmarked
                            ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                            : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Bookmark className="w-4 h-4" fill={bookmarked ? 'currentColor' : 'none'} />
                      </button>
                    </div>
                  </div>

                  {/* Meaning & EN Definition */}
                  <div className="mt-3 space-y-1">
                    <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">{v.meaningVi}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{v.definitionEn}</p>
                  </div>

                  {/* Example */}
                  <div className="mt-3.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm text-slate-800 dark:text-slate-100 font-medium leading-snug">
                        “{v.exampleEn}”
                      </p>
                      <SpeakButton text={v.exampleEn} />
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{v.exampleVi}</p>
                  </div>

                  {/* Collocations & Synonyms/Antonyms */}
                  <div className="mt-3.5 space-y-2 text-xs">
                    {v.collocations.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-semibold text-slate-500">Collocations:</span>
                        {v.collocations.map((c) => (
                          <span
                            key={c}
                            className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-500 dark:text-slate-400">
                      {v.synonyms && v.synonyms.length > 0 && (
                        <span>
                          <strong className="text-emerald-600 dark:text-emerald-400">Synonyms:</strong>{' '}
                          {v.synonyms.join(', ')}
                        </span>
                      )}
                      {v.antonyms && v.antonyms.length > 0 && (
                        <span>
                          <strong className="text-rose-600 dark:text-rose-400">Antonyms:</strong>{' '}
                          {v.antonyms.join(', ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Footer Controls */}
                <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleVocabMastered(topic.id, v.id, !isMastered)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        isMastered
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {isMastered ? 'Đã thuộc' : 'Đánh dấu đã thuộc'}
                    </button>

                    <button
                      onClick={() => toggleVocabNeedReview(topic.id, v.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        needReview
                          ? 'bg-amber-500 text-white'
                          : 'bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/50 dark:text-amber-300'
                      }`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {needReview ? 'Đang ôn tập' : 'Chưa thuộc'}
                    </button>
                  </div>

                  <button
                    onClick={() => saveVocabToNotebook(v)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="Lưu vào Sổ từ vựng cá nhân"
                  >
                    <NotebookPen className="w-3.5 h-3.5" /> Sổ từ
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
