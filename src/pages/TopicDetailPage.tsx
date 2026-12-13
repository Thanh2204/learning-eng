import React, { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  LayoutList,
  BookA,
  GraduationCap,
  Quote,
  Dumbbell,
  MessageSquareText,
  Headphones,
  Bookmark,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { ALL_TOPICS, getLevelById, getTopicBySlug } from '../data';
import { useApp } from '../context/AppContext';
import { PracticeMode } from '../types';
import { Badge, ProgressBar, StatusBadge } from '../components/ui/CommonUI';
import { TopicOverviewSection } from '../components/topic/TopicOverviewSection';
import { VocabularySection } from '../components/topic/VocabularySection';
import { GrammarSection } from '../components/topic/GrammarSection';
import { ExamplesSection } from '../components/topic/ExamplesSection';
import { PracticeSection } from '../components/practice/PracticeSection';
import { ConversationSection } from '../components/conversation/ConversationSection';
import { ShadowingSection } from '../components/shadowing/ShadowingSection';

type TopicTab =
  | 'overview'
  | 'vocabulary'
  | 'grammar'
  | 'examples'
  | 'practice'
  | 'conversation'
  | 'shadowing';

const TABS: { id: TopicTab; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutList },
  { id: 'vocabulary', label: 'Vocabulary', icon: BookA },
  { id: 'grammar', label: 'Grammar', icon: GraduationCap },
  { id: 'examples', label: 'Examples', icon: Quote },
  { id: 'practice', label: 'Practice (6)', icon: Dumbbell },
  { id: 'conversation', label: 'Conversation', icon: MessageSquareText },
  { id: 'shadowing', label: 'Shadowing', icon: Headphones },
];

export const TopicDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { markTopicVisited, getTopicBreakdown, toggleBookmark, isBookmarked } = useApp();

  const topic = getTopicBySlug(slug || '');
  const activeTab = (searchParams.get('tab') as TopicTab) || 'overview';
  const practiceModeParam = (searchParams.get('mode') as PracticeMode) || 'flashcards';

  useEffect(() => {
    if (topic) {
      markTopicVisited(topic.id);
    }
  }, [topic, markTopicVisited]);

  if (!topic) {
    return (
      <div className="text-center py-16 space-y-4">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Không tìm thấy Topic này</h2>
        <button
          onClick={() => navigate('/roadmap')}
          className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          Quay lại Learning Roadmap
        </button>
      </div>
    );
  }

  const level = getLevelById(topic.levelId);
  const breakdown = getTopicBreakdown(topic);
  const bookmarked = isBookmarked('topic', topic.id);
  const isIeltsTrack = level?.track === 'ielts_topics' || level?.track === 'ielts_book';
  const backPath =
    level?.track === 'ielts_book'
      ? '/ielts?section=cambridge_book'
      : level?.track === 'ielts_topics'
      ? '/ielts?section=topics'
      : '/roadmap';
  const backLabel =
    level?.track === 'ielts_book'
      ? 'Cambridge Vocabulary for IELTS (Unit 1–25)'
      : level?.track === 'ielts_topics'
      ? 'IELTS Hub'
      : 'General & IT Roadmap';

  const sameTrackTopics = ALL_TOPICS.filter((t) => t.levelId === topic.levelId).sort(
    (a, b) => a.orderIndex - b.orderIndex
  );
  const topicIndex = sameTrackTopics.findIndex((t) => t.id === topic.id);
  const prevTopic = topicIndex > 0 ? sameTrackTopics[topicIndex - 1] : null;
  const nextTopic = topicIndex < sameTrackTopics.length - 1 ? sameTrackTopics[topicIndex + 1] : null;
  void isIeltsTrack;

  const setTab = (tab: string) => {
    setSearchParams({ tab });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Topic Header */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            onClick={() => navigate(backPath)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> {backLabel}
          </button>

          <div className="flex items-center gap-2">
            {prevTopic && (
              <button
                onClick={() => navigate(`/topics/${prevTopic.slug}`)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Topic trước
              </button>
            )}
            {nextTopic && (
              <button
                onClick={() => navigate(`/topics/${nextTopic.slug}`)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Topic tiếp <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              {level && (
                <Badge
                  variant={
                    level.code === 'A2'
                      ? 'emerald'
                      : level.code === 'B1'
                      ? 'indigo'
                      : level.code === 'B1-B2'
                      ? 'violet'
                      : level.code === 'CAMBRIDGE IELTS'
                      ? 'amber'
                      : 'rose'
                  }
                >
                  {level.code === 'CAMBRIDGE IELTS'
                    ? 'Cambridge Vocab for IELTS'
                    : `Level ${level.orderIndex} • ${level.code}`}
                </Badge>
              )}
              <StatusBadge status={breakdown.status} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
              {topic.title}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{topic.viTitle}</p>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-40 sm:w-48">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-500">Hoàn thành</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {breakdown.completionPercent}%
                </span>
              </div>
              <ProgressBar
                value={breakdown.completionPercent}
                color={breakdown.status === 'completed' ? 'emerald' : 'indigo'}
                size="sm"
              />
            </div>

            <button
              onClick={() =>
                toggleBookmark({
                  itemType: 'topic',
                  itemId: topic.id,
                  topicId: topic.id,
                  title: topic.title,
                  subtitle: topic.viTitle,
                })
              }
              className={`p-2.5 rounded-xl border transition-colors ${
                bookmarked
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:border-indigo-700 dark:text-indigo-400'
                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="Bookmark Topic"
            >
              <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        {/* Sticky Tab Navigation */}
        <div className="flex flex-wrap items-center gap-1.5 pb-1 border-b border-slate-200 dark:border-slate-800">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-t-xl text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Section Content */}
      <div>
        {activeTab === 'overview' && <TopicOverviewSection topic={topic} onJumpTab={setTab} />}
        {activeTab === 'vocabulary' && <VocabularySection topic={topic} />}
        {activeTab === 'grammar' && <GrammarSection topic={topic} />}
        {activeTab === 'examples' && <ExamplesSection topic={topic} />}
        {activeTab === 'practice' && (
          <PracticeSection topic={topic} initialMode={practiceModeParam} />
        )}
        {activeTab === 'conversation' && <ConversationSection topic={topic} />}
        {activeTab === 'shadowing' && <ShadowingSection topicId={topic.id} />}
      </div>
    </div>
  );
};
