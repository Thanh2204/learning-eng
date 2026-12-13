import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  BookOpen,
  Languages,
  FileText,
  MessageSquare,
  Youtube,
  ArrowRight,
} from 'lucide-react';
import { ALL_CONVERSATIONS, ALL_GRAMMAR, ALL_TOPICS, ALL_VOCAB } from '../../data';
import { useApp } from '../../context/AppContext';

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { data } = useApp();

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const topics = ALL_TOPICS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.viTitle.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tags.some((tag) => tag.toLowerCase().includes(q))
    ).slice(0, 4);

    const vocab = ALL_VOCAB.filter(
      (v) =>
        v.word.toLowerCase().includes(q) ||
        v.meaningVi.toLowerCase().includes(q) ||
        v.exampleEn.toLowerCase().includes(q)
    ).slice(0, 6);

    const grammar = ALL_GRAMMAR.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.formula.toLowerCase().includes(q) ||
        g.usageVi.toLowerCase().includes(q)
    ).slice(0, 4);

    const conversations = ALL_CONVERSATIONS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.situationVi.toLowerCase().includes(q) ||
        c.topicTitle.toLowerCase().includes(q)
    ).slice(0, 4);

    const videos = data.shadowingVideos
      .filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          v.difficulty.toLowerCase().includes(q)
      )
      .slice(0, 4);

    const total = topics.length + vocab.length + grammar.length + conversations.length + videos.length;
    return { topics, vocab, grammar, conversations, videos, total };
  }, [query, data.shadowingVideos]);

  if (!open) return null;

  const go = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-start justify-center pt-16 sm:pt-24 px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm Topic, từ vựng, ngữ pháp, hội thoại hoặc video Shadowing..."
            className="flex-1 bg-transparent text-sm sm:text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3 space-y-4">
          {!results ? (
            <div className="py-8 px-4 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Thử tìm: <span className="font-medium text-indigo-600 dark:text-indigo-400">IELTS</span>,{' '}
                <span className="font-medium text-indigo-600 dark:text-indigo-400">carbon</span>,{' '}
                <span className="font-medium text-indigo-600 dark:text-indigo-400">obsolete</span>,{' '}
                <span className="font-medium text-indigo-600 dark:text-indigo-400">bug</span> hoặc{' '}
                <span className="font-medium text-indigo-600 dark:text-indigo-400">stand-up</span>.
              </p>
            </div>
          ) : results.total === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              Không tìm thấy kết quả phù hợp cho “{query}”.
            </div>
          ) : (
            <>
              {results.topics.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Topics
                  </p>
                  <div className="space-y-1">
                    {results.topics.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => go(`/topics/${t.slug}`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <BookOpen className="w-4 h-4 text-indigo-500 shrink-0" />
                          <div className="truncate">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {t.title} — {t.viTitle}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.vocab.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Vocabulary
                  </p>
                  <div className="space-y-1">
                    {results.vocab.map((v) => {
                      const topic = ALL_TOPICS.find((t) => t.id === v.topicId);
                      return (
                        <button
                          key={v.id}
                          onClick={() => go(`/topics/${topic?.slug || 'self-introduction'}?tab=vocabulary`)}
                          className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Languages className="w-4 h-4 text-emerald-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                                {v.word} <span className="text-xs text-slate-400 font-normal">{v.ipa}</span>
                              </p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{v.meaningVi}</p>
                            </div>
                          </div>
                          <span className="text-xs text-slate-400 shrink-0">{topic?.title}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {results.grammar.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Grammar
                  </p>
                  <div className="space-y-1">
                    {results.grammar.map((g) => (
                      <button
                        key={g.id}
                        onClick={() => go(`/topics/${g.topicSlug}?tab=grammar`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="w-4 h-4 text-amber-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {g.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{g.topicTitle}</p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.conversations.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Real-life Conversations
                  </p>
                  <div className="space-y-1">
                    {results.conversations.map((c) => (
                      <button
                        key={c.id}
                        onClick={() => go(`/topics/${c.topicSlug}?tab=conversation`)}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <MessageSquare className="w-4 h-4 text-violet-500 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                              {c.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate">{c.topicTitle}</p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.videos.length > 0 && (
                <div>
                  <p className="px-2 pb-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Shadowing Videos
                  </p>
                  <div className="space-y-1">
                    {results.videos.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => go('/shadowing')}
                        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Youtube className="w-4 h-4 text-rose-500 shrink-0" />
                          <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {v.title}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400">{v.difficulty}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
