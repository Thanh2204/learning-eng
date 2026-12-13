import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  BookA,
  GraduationCap,
  Dumbbell,
  MessageSquareText,
  Target,
  StickyNote,
  Save,
  ArrowRight,
} from 'lucide-react';
import { Topic } from '../../types';
import { useApp } from '../../context/AppContext';
import { getLevelById } from '../../data';
import { Badge, Card, ProgressBar, StatusBadge } from '../ui/CommonUI';

interface TopicOverviewSectionProps {
  topic: Topic;
  onJumpTab: (tab: string) => void;
}

export const TopicOverviewSection: React.FC<TopicOverviewSectionProps> = ({ topic, onJumpTab }) => {
  const { data, getTopicBreakdown, saveTopicNote, notify } = useApp();
  const level = getLevelById(topic.levelId);
  const breakdown = getTopicBreakdown(topic);
  const [noteText, setNoteText] = useState(data.topicNotes[topic.id] || '');

  useEffect(() => {
    setNoteText(data.topicNotes[topic.id] || '');
  }, [topic.id, data.topicNotes]);

  const handleSaveNote = () => {
    saveTopicNote(topic.id, noteText);
    notify('Đã lưu ghi chú cho Topic này.', 'success');
  };

  const checklist = [
    {
      label: `Ghi nhớ tối thiểu ${breakdown.vocabTargetCount}/${topic.vocabulary.length} từ vựng (≥70%)`,
      current: `${breakdown.vocabMasteredCount}/${topic.vocabulary.length}`,
      done: breakdown.vocabDone,
      tab: 'vocabulary',
      actionLabel: 'Học từ vựng',
    },
    {
      label: `Hoàn thành bài tập áp dụng ít nhất ${breakdown.grammarTargetCount} điểm ngữ pháp`,
      current: `${breakdown.grammarCompletedCount}/${topic.grammar.length}`,
      done: breakdown.grammarDone,
      tab: 'grammar',
      actionLabel: 'Xem ngữ pháp',
    },
    {
      label: `Đạt ≥ 70% điểm ở tối thiểu ${breakdown.practiceTargetCount}/6 chế độ Practice`,
      current: `${breakdown.passedPracticeModesCount}/6 chế độ đạt`,
      done: breakdown.practiceDone,
      tab: 'practice',
      actionLabel: 'Luyện tập',
    },
    {
      label: 'Hoàn thành ít nhất 1 tình huống Real-life Conversation / Role-play',
      current: `${breakdown.conversationCompletedCount}/${topic.conversations.length}`,
      done: breakdown.conversationDone,
      tab: 'conversation',
      actionLabel: 'Thực hành hội thoại',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Description & Objectives */}
        <Card className="lg:col-span-2 p-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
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
            <span className="text-xs text-slate-500 flex items-center gap-1 ml-auto">
              <Clock className="w-3.5 h-3.5" /> Thời gian dự kiến: ~{topic.estimatedMinutes} phút
            </span>
          </div>

          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">{topic.title}</h2>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">{topic.viTitle}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-3 leading-relaxed">
              {topic.description}
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <BookA className="w-3.5 h-3.5 text-emerald-500" /> Từ vựng
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">{topic.vocabulary.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-500" /> Ngữ pháp
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">{topic.grammar.length}</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Dumbbell className="w-3.5 h-3.5 text-amber-500" /> Chế độ Practice
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">6</p>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <MessageSquareText className="w-3.5 h-3.5 text-violet-500" /> Tình huống
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                {topic.conversations.length}
              </p>
            </div>
          </div>

          {/* Objectives */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-2.5">
              <Target className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Mục tiêu sau khi hoàn thành Topic
            </h3>
            <ul className="space-y-2">
              {topic.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-600 dark:text-slate-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Grammar Preview */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Ngữ pháp trọng tâm trong Topic
            </h3>
            <div className="flex flex-wrap gap-2">
              {topic.grammar.map((g) => (
                <button
                  key={g.id}
                  onClick={() => onJumpTab('grammar')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-medium hover:bg-indigo-100 dark:hover:bg-indigo-900/70 transition-colors"
                >
                  {g.title}
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Mastery Completion Checklist */}
        <Card className="p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Điều kiện hoàn thành Topic</h3>
              <span className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                {breakdown.completionPercent}%
              </span>
            </div>
            <ProgressBar
              value={breakdown.completionPercent}
              color={breakdown.status === 'completed' ? 'emerald' : 'indigo'}
            />
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
              Topic chỉ chuyển sang <strong>Completed</strong> khi bạn đạt đủ cả 4 tiêu chí thực hành dưới đây.
            </p>

            <div className="mt-5 space-y-3">
              {checklist.map((item, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border ${
                    item.done
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                      : 'bg-slate-50/70 dark:bg-slate-800/50 border-slate-200/80 dark:border-slate-700/70'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-slate-800 dark:text-slate-200 leading-snug">
                        {item.label}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[11px] font-semibold text-slate-500">{item.current}</span>
                        <button
                          onClick={() => onJumpTab(item.tab)}
                          className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
                        >
                          {item.actionLabel} <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onJumpTab('vocabulary')}
            className="mt-5 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Bắt đầu học từ vựng</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </Card>
      </div>

      {/* Personal Topic Notes */}
      <Card className="p-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <StickyNote className="w-4 h-4 text-amber-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Ghi chú cá nhân cho Topic này</h3>
          </div>
          <button
            onClick={handleSaveNote}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-300 text-xs font-semibold transition-colors"
          >
            <Save className="w-3.5 h-3.5" /> Lưu ghi chú
          </button>
        </div>
        <textarea
          rows={3}
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Ghi lại cấu trúc hay, câu áp dụng riêng cho dự án của bạn hoặc điểm cần lưu ý..."
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </Card>
    </div>
  );
};
