import React, { useState } from 'react';
import { Bookmark, Eye, EyeOff } from 'lucide-react';
import { Topic } from '../../types';
import { useApp } from '../../context/AppContext';
import { Badge, Card, SpeakButton } from '../ui/CommonUI';
import { VoicePronunciationCheck } from '../ui/VoicePronunciationCheck';

interface ExamplesSectionProps {
  topic: Topic;
}

export const ExamplesSection: React.FC<ExamplesSectionProps> = ({ topic }) => {
  const { toggleBookmark, isBookmarked } = useApp();
  const [showTranslations, setShowTranslations] = useState(true);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Câu ví dụ thực tế ({topic.examples.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Các mẫu câu tự nhiên dùng trực tiếp trong giao tiếp và công việc. Hãy bấm nghe và đọc nhại theo.
          </p>
        </div>

        <button
          onClick={() => setShowTranslations((p) => !p)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          {showTranslations ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          {showTranslations ? 'Ẩn bản dịch để tự kiểm tra' : 'Hiện bản dịch tiếng Việt'}
        </button>
      </div>

      <div className="space-y-3">
        {topic.examples.map((ex, idx) => {
          const bookmarked = isBookmarked('example', ex.id);
          return (
            <Card key={ex.id} className="p-5 space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <Badge variant="indigo">{ex.contextTag}</Badge>
                </div>

                <div className="flex items-center gap-1.5">
                  <SpeakButton text={ex.sentenceEn} label="Nghe câu" />
                  <button
                    onClick={() =>
                      toggleBookmark({
                        itemType: 'example',
                        itemId: ex.id,
                        topicId: topic.id,
                        title: ex.sentenceEn,
                        subtitle: ex.translationVi,
                      })
                    }
                    className={`p-1.5 rounded-lg transition-colors ${
                      bookmarked
                        ? 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60'
                        : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              <p className="text-base font-semibold text-slate-900 dark:text-white leading-relaxed">
                {ex.sentenceEn}
              </p>

              {showTranslations && (
                <p className="text-sm text-slate-600 dark:text-slate-300">{ex.translationVi}</p>
              )}

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <div>
                    <strong className="text-indigo-600 dark:text-indigo-400">Cách dùng:</strong> {ex.usageNoteVi}
                  </div>
                </div>
                <VoicePronunciationCheck targetText={ex.sentenceEn} compact />
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
