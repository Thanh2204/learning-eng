import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  BookA,
  GraduationCap,
  MessageSquare,
  ArrowRight,
  CheckCircle2,
  Award,
} from 'lucide-react';
import {
  ALL_IELTS_TOPICS,
  GENERAL_IT_LEVELS,
  GENERAL_IT_TOPICS,
} from '../data';
import { useApp } from '../context/AppContext';
import { TopicStatus } from '../types';
import { Badge, Card, ProgressBar, StatusBadge } from '../components/ui/CommonUI';

export const RoadmapPage: React.FC = () => {
  const { getTopicBreakdown } = useApp();
  const navigate = useNavigate();
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<TopicStatus | 'all'>('all');

  const visibleLevels =
    selectedLevel === 'all'
      ? GENERAL_IT_LEVELS
      : GENERAL_IT_LEVELS.filter((l) => l.id === selectedLevel);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            General & IT/QA Learning Roadmap
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Lộ trình giao tiếp thực chiến ({GENERAL_IT_TOPICS.length} Topics qua 3 Levels): Đời sống (A2) → Công sở (B1) → Chuyên ngành IT & QA (B1–B2).
          </p>
        </div>

        {/* Status Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TopicStatus | 'all')}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-200"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </div>

      {/* Cross-link Banner to Separate IELTS Module */}
      <Card
        onClick={() => navigate('/ielts')}
        className="p-4 sm:p-5 bg-gradient-to-r from-rose-50 via-indigo-50/70 to-amber-50/70 dark:from-rose-950/30 dark:via-indigo-950/30 dark:to-amber-950/20 border-rose-200/80 dark:border-rose-900/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              Đang tìm lộ trình luyện thi IELTS?
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
              Chuyên mục <strong>IELTS Hub</strong> được tách riêng với {ALL_IELTS_TOPICS.length} bài học (6 Chủ đề IELTS trọng tâm + trọn bộ 20 Units sách Cambridge Vocabulary for IELTS).
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold shrink-0 w-fit">
          Mở IELTS Hub <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </Card>

      {/* Quick Level Pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setSelectedLevel('all')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            selectedLevel === 'all'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
          }`}
        >
          Tất cả ({GENERAL_IT_TOPICS.length})
        </button>
        {GENERAL_IT_LEVELS.map((l) => {
          const count = GENERAL_IT_TOPICS.filter((t) => t.levelId === l.id).length;
          const active = selectedLevel === l.id;
          return (
            <button
              key={l.id}
              onClick={() => setSelectedLevel(l.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
              }`}
            >
              Level {l.orderIndex}: {l.code} ({count})
            </button>
          );
        })}
      </div>

      {/* Levels & Topic Cards */}
      <div className="space-y-8">
        {visibleLevels.map((level) => {
          const allInLevel = GENERAL_IT_TOPICS.filter((t) => t.levelId === level.id);
          const levelTopics = allInLevel.filter((t) =>
            statusFilter === 'all' ? true : getTopicBreakdown(t).status === statusFilter
          );
          const completedInLevel = allInLevel.filter(
            (t) => getTopicBreakdown(t).status === 'completed'
          ).length;

          return (
            <section key={level.id} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2.5">
                    <Badge
                      variant={
                        level.code === 'A2'
                          ? 'emerald'
                          : level.code === 'B1'
                          ? 'indigo'
                          : 'violet'
                      }
                    >
                      Level {level.orderIndex} • {level.code}
                    </Badge>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">{level.title}</h2>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{level.description}</p>
                </div>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                  {completedInLevel}/{allInLevel.length} Topics hoàn thành
                </span>
              </div>

              {levelTopics.length === 0 ? (
                <p className="text-sm text-slate-500 italic py-4">
                  Không có Topic nào khớp bộ lọc trạng thái trong Level này.
                </p>
              ) : (
                <div className="grid md:grid-cols-2 gap-4">
                  {levelTopics.map((topic) => {
                    const b = getTopicBreakdown(topic);
                    return (
                      <Card
                        key={topic.id}
                        onClick={() => navigate(`/topics/${topic.slug}`)}
                        className="p-5 flex flex-col justify-between group"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                                Topic {topic.orderIndex}
                              </span>
                              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                                {topic.title}
                              </h3>
                              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                                {topic.viTitle}
                              </p>
                            </div>
                            <StatusBadge status={b.status} />
                          </div>

                          <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 line-clamp-2">
                            {topic.description}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 mt-4 text-xs text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" /> ~{topic.estimatedMinutes} phút
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <BookA className="w-3.5 h-3.5" /> {topic.vocabulary.length} từ vựng
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <GraduationCap className="w-3.5 h-3.5" /> {topic.grammar.length} ngữ pháp
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3.5 h-3.5" /> {topic.conversations.length} hội thoại
                            </span>
                          </div>
                        </div>

                        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="text-slate-500">Tiến độ hoàn thành thực tế</span>
                            <span className="font-bold text-slate-800 dark:text-slate-200">
                              {b.completionPercent}%
                            </span>
                          </div>
                          <ProgressBar
                            value={b.completionPercent}
                            color={b.status === 'completed' ? 'emerald' : 'indigo'}
                            size="sm"
                          />
                          <div className="flex items-center justify-between mt-3">
                            <span className="text-xs text-slate-500 flex items-center gap-1">
                              {b.status === 'completed' ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Đã đạt chuẩn hoàn thành
                                </>
                              ) : (
                                `Practice đạt: ${b.passedPracticeModesCount}/3 • Từ thuộc: ${b.vocabMasteredCount}/${topic.vocabulary.length}`
                              )}
                            </span>
                            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                              Vào học <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
