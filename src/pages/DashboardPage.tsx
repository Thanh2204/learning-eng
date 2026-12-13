import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Flame,
  Target,
  Sparkles,
  BookA,
  GraduationCap,
  Dumbbell,
  MessageSquareText,
  ArrowRight,
  Clock,
  CheckCircle2,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  ALL_TOPICS,
  ALL_VOCAB,
  CAMBRIDGE_BOOK_TOPICS,
  GENERAL_IT_LEVELS,
  IELTS_THEMATIC_TOPICS,
} from '../data';
import { useApp } from '../context/AppContext';
import { getTodayKey } from '../services/storageRepository';
import { Badge, Card, ProgressBar, StatusBadge } from '../components/ui/CommonUI';
import { DailySprintModal } from '../components/dashboard/DailySprintModal';

export const DashboardPage: React.FC = () => {
  const { data, getTopicBreakdown, dueReviewVocab } = useApp();
  const navigate = useNavigate();
  const [sprintOpen, setSprintOpen] = useState(false);

  const stats = useMemo(() => {
    let completedTopics = 0;
    let inProgressTopics = 0;
    let totalCompletion = 0;

    ALL_TOPICS.forEach((t) => {
      const b = getTopicBreakdown(t);
      totalCompletion += b.completionPercent;
      if (b.status === 'completed') completedTopics++;
      else if (b.status === 'in_progress') inProgressTopics++;
    });

    const overallPercent = Math.round(totalCompletion / ALL_TOPICS.length);
    const masteredVocab = Object.values(data.vocabSrs).filter((r) => r.status === 'mastered').length;
    const avgScore =
      data.practiceAttempts.length > 0
        ? Math.round(
            data.practiceAttempts.reduce((acc, a) => acc + a.score, 0) / data.practiceAttempts.length
          )
        : 0;

    const today = data.dailyLogs[getTodayKey()] || {
      date: getTodayKey(),
      minutesStudied: 0,
      vocabReviewed: 0,
      practicesCompleted: 0,
    };

    return {
      completedTopics,
      inProgressTopics,
      overallPercent,
      masteredVocab,
      avgScore,
      today,
    };
  }, [data, getTopicBreakdown]);

  // Continue Learning: most recently studied topic that is in_progress
  const continueTopic = useMemo(() => {
    const entries = Object.values(data.topicProgress)
      .filter((p) => p.status === 'in_progress')
      .sort((a, b) => new Date(b.lastStudiedAt).getTime() - new Date(a.lastStudiedAt).getTime());
    if (entries.length > 0) {
      return ALL_TOPICS.find((t) => t.id === entries[0].topicId) || null;
    }
    return null;
  }, [data.topicProgress]);

  // Recommended next topic: first not_started topic (or first incomplete topic)
  const recommendedTopic = useMemo(() => {
    const notStarted = ALL_TOPICS.find((t) => getTopicBreakdown(t).status === 'not_started');
    return notStarted || continueTopic || ALL_TOPICS[0];
  }, [getTopicBreakdown, continueTopic]);

  const primaryCtaTopic = continueTopic || recommendedTopic;

  const dailyVocabPct = Math.min(
    100,
    Math.round((stats.today.vocabReviewed / Math.max(1, data.goals.dailyVocabGoal)) * 100)
  );
  const dailyMinPct = Math.min(
    100,
    Math.round((stats.today.minutesStudied / Math.max(1, data.goals.dailyMinutesGoal)) * 100)
  );

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-indigo-600 to-blue-600 text-white p-6 sm:p-8 shadow-card">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>Chuỗi học tập: {data.streakCount} ngày liên tiếp</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Chào {data.profile?.displayName}, sẵn sàng luyện tiếng Anh hôm nay chưa?
            </h1>
            <p className="mt-2 text-sm sm:text-base text-indigo-100">
              {continueTopic
                ? `Bạn đang học dở Topic "${continueTopic.title}" (${getTopicBreakdown(continueTopic).completionPercent}%). Tiếp tục ngay để hoàn thành mục tiêu hôm nay!`
                : `Bắt đầu từ Topic đề xuất "${recommendedTopic.title}" — lộ trình A2 → B2 kết hợp giao tiếp & IT/QA.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => navigate(`/topics/${primaryCtaTopic.slug}`)}
              className="px-6 py-3.5 rounded-2xl bg-white text-indigo-700 hover:bg-indigo-50 font-bold text-sm flex items-center gap-2 shadow-lg transition-transform active:scale-[0.99]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{continueTopic ? 'Continue Learning' : 'Start Learning'}</span>
            </button>
            <button
              onClick={() => setSprintOpen(true)}
              className="px-4 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold text-sm flex items-center gap-1.5 shadow-md transition-colors"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>5-Min Sprint</span>
            </button>
            <button
              onClick={() => navigate('/studio')}
              className="px-4 py-3.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-semibold text-sm transition-colors"
            >
              Speaking & Writing
            </button>
          </div>
        </div>
      </div>

      <DailySprintModal open={sprintOpen} onClose={() => setSprintOpen(false)} />

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Tiến độ tổng thể</span>
            <TrendingUp className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{stats.overallPercent}%</p>
          <ProgressBar value={stats.overallPercent} size="sm" className="mt-2.5" />
          <p className="text-xs text-slate-500 mt-1.5">
            {stats.completedTopics}/{ALL_TOPICS.length} Topics hoàn thành
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Từ vựng đã nhớ</span>
            <BookA className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {stats.masteredVocab}
            <span className="text-sm font-normal text-slate-400">/{ALL_VOCAB.length}</span>
          </p>
          <p className="text-xs text-slate-500 mt-3">
            {dueReviewVocab.length > 0 ? `${dueReviewVocab.length} từ đến hạn ôn` : 'Không có từ tồn đọng'}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Điểm Practice TB</span>
            <CheckCircle2 className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">
            {data.practiceAttempts.length > 0 ? `${stats.avgScore}%` : '—'}
          </p>
          <p className="text-xs text-slate-500 mt-3">{data.practiceAttempts.length} lượt bài tập đã làm</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Learning Streak</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 dark:text-white mt-2">{data.streakCount} ngày</p>
          <p className="text-xs text-slate-500 mt-3">
            Tổng thời gian: {Math.floor(data.totalStudySeconds / 60)} phút
          </p>
        </Card>
      </div>

      {/* Middle Grid: Daily Goal + Daily Review + Recommended */}
      <div className="grid lg:grid-cols-3 gap-5">
        {/* Daily Goal */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h2 className="font-bold text-slate-900 dark:text-white">Daily Goal</h2>
              </div>
              <button
                onClick={() => navigate('/progress')}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                Điều chỉnh
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Từ vựng hôm nay</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {stats.today.vocabReviewed} / {data.goals.dailyVocabGoal} từ
                  </span>
                </div>
                <ProgressBar value={dailyVocabPct} color="emerald" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Thời gian học hôm nay</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {Math.round(stats.today.minutesStudied)} / {data.goals.dailyMinutesGoal} phút
                  </span>
                </div>
                <ProgressBar value={dailyMinPct} color="indigo" />
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            Hôm nay đã hoàn thành <strong className="text-slate-700 dark:text-slate-200">{stats.today.practicesCompleted}</strong> bài luyện tập.
          </p>
        </Card>

        {/* Daily Review (Smart Review) */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <h2 className="font-bold text-slate-900 dark:text-white">Daily Review (SM-2)</h2>
              </div>
              <Badge variant={dueReviewVocab.length > 0 ? 'amber' : 'emerald'}>
                {dueReviewVocab.length} cần ôn
              </Badge>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {dueReviewVocab.length > 0
                ? `Bạn có ${dueReviewVocab.length} từ vựng đến lịch nhắc lại theo Spaced Repetition. Dành 3 phút ôn ngay để giữ trí nhớ dài hạn.`
                : 'Chưa có từ nào đến hạn ôn tập. Hãy học thêm từ mới trong các Topic hoặc đánh dấu "Need to Review" để tạo danh sách ôn thông minh.'}
            </p>
          </div>
          <button
            onClick={() => navigate('/review')}
            className="mt-5 w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Mở Smart Review</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </Card>

        {/* Recommended / Continue Topic */}
        <Card className="p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <Badge variant="indigo">
                {continueTopic ? 'Continue Learning' : 'Recommended Next'}
              </Badge>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {primaryCtaTopic.estimatedMinutes}p
              </span>
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              {primaryCtaTopic.title}
            </h3>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">
              {primaryCtaTopic.viTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
              {primaryCtaTopic.description}
            </p>
            <div className="mt-3">
              <ProgressBar value={getTopicBreakdown(primaryCtaTopic).completionPercent} size="sm" />
            </div>
          </div>
          <button
            onClick={() => navigate(`/topics/${primaryCtaTopic.slug}`)}
            className="mt-4 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <span>Vào học Topic này</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </Card>
      </div>

      {/* Quick Access */}
      <div>
        <h2 className="text-base font-bold text-slate-900 dark:text-white mb-3">Truy cập nhanh</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Vocabulary',
              desc: `${ALL_VOCAB.length} từ chọn lọc kèm IPA & Audio`,
              to: '/vocabulary',
              icon: BookA,
              color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
            },
            {
              title: 'Grammar',
              desc: 'Ngữ pháp ứng dụng & lỗi thường gặp',
              to: '/grammar',
              icon: GraduationCap,
              color: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400',
            },
            {
              title: 'Practice',
              desc: '6 chế độ luyện tập tương tác',
              to: '/practice',
              icon: Dumbbell,
              color: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
            },
            {
              title: 'Conversation',
              desc: 'Tình huống thực tế & Role-play AI',
              to: '/conversation',
              icon: MessageSquareText,
              color: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.to} onClick={() => navigate(item.to)} className="p-4 flex items-start gap-3.5">
                <div className={`p-2.5 rounded-xl shrink-0 ${item.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.desc}</p>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Module 1: General & IT/QA Roadmap Overview */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Module 1: Giao tiếp & IT/QA Roadmap (3 Levels • 22 Topics)
          </h2>
          <button
            onClick={() => navigate('/roadmap')}
            className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            Xem toàn bộ <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid lg:grid-cols-3 gap-5">
          {GENERAL_IT_LEVELS.map((level) => {
            const levelTopics = ALL_TOPICS.filter((t) => t.levelId === level.id);
            const avgPct = Math.round(
              levelTopics.reduce((sum, t) => sum + getTopicBreakdown(t).completionPercent, 0) /
                Math.max(1, levelTopics.length)
            );
            const levelVariant =
              level.code === 'A2' ? 'emerald' : level.code === 'B1' ? 'indigo' : 'violet';
            return (
              <Card key={level.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant={levelVariant}>
                      Level {level.orderIndex} • {level.code}
                    </Badge>
                    <span className="text-xs font-semibold text-slate-500">
                      {levelTopics.length} Topics • {avgPct}%
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white">{level.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{level.viTitle}</p>
                  <ProgressBar value={avgPct} size="sm" className="my-3" />
                  <div className="space-y-2 mt-3 max-h-56 overflow-y-auto pr-1">
                    {levelTopics.map((t) => {
                      const b = getTopicBreakdown(t);
                      return (
                        <button
                          key={t.id}
                          onClick={() => navigate(`/topics/${t.slug}`)}
                          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-left transition-colors"
                        >
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                            {t.title}
                          </span>
                          <StatusBadge status={b.status} />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Module 2: Dedicated IELTS Hub Overview */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Module 2: IELTS Mastery Hub ({IELTS_THEMATIC_TOPICS.length + CAMBRIDGE_BOOK_TOPICS.length} Bài học — Chủ đề & Sách Cambridge)
          </h2>
          <button
            onClick={() => navigate('/ielts')}
            className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline flex items-center gap-1"
          >
            Mở IELTS Hub <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {/* Sub-module A: IELTS Thematic Topics */}
          <Card className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Badge variant="rose">IELTS theo Chủ đề • Band 6.5–8.0+</Badge>
                <span className="text-xs font-semibold text-slate-500">
                  {IELTS_THEMATIC_TOPICS.length} Topics
                </span>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                Chủ đề IELTS Speaking & Writing Trọng tâm
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Technology & AI, Environment, Education, Urbanization, Media & Society.
              </p>
              <div className="space-y-2 mt-3 max-h-52 overflow-y-auto pr-1">
                {IELTS_THEMATIC_TOPICS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => navigate(`/topics/${t.slug}`)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-left transition-colors"
                  >
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {t.title}
                    </span>
                    <StatusBadge status={getTopicBreakdown(t).status} />
                  </button>
                ))}
              </div>
            </div>
          </Card>

          {/* Sub-module B: Cambridge Vocabulary for IELTS (Unit 1 -> 25) */}
          <Card className="p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <Badge variant="amber">Sách Cambridge • Trọn bộ {CAMBRIDGE_BOOK_TOPICS.length} Units</Badge>
                <span className="text-xs font-semibold text-slate-500 whitespace-nowrap shrink-0">
                  Unit 1 → 25
                </span>
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white">
                Cambridge Vocabulary for IELTS (Pauline Cullen)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Học bài bản trọn bộ Unit 1 (Growing up) đến Unit 25 (General Training Writing) với hơn 1.180 từ vựng, 6 chế độ luyện tập & IELTS Speaking.
              </p>
              <div className="space-y-2 mt-3 max-h-52 overflow-y-auto pr-1">
                {CAMBRIDGE_BOOK_TOPICS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => navigate(`/topics/${t.slug}`)}
                    className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/70 hover:bg-amber-50 dark:hover:bg-amber-950/40 text-left transition-colors"
                  >
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {t.title}
                    </span>
                    <StatusBadge status={getTopicBreakdown(t).status} />
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
