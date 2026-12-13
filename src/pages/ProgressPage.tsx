import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Flame,
  Clock,
  CheckCircle2,
  BookA,
  Target,
  Award,
  Save,
} from 'lucide-react';
import { ALL_TOPICS, ALL_VOCAB } from '../data';
import { useApp } from '../context/AppContext';
import { getTodayKey } from '../services/storageRepository';
import { Badge, Card, ProgressBar, StatusBadge } from '../components/ui/CommonUI';
import { StudyHeatmap } from '../components/progress/StudyHeatmap';

export const ProgressPage: React.FC = () => {
  const { data, getTopicBreakdown, updateGoals } = useApp();
  const navigate = useNavigate();

  const [dailyVocabGoal, setDailyVocabGoal] = useState(data.goals.dailyVocabGoal);
  const [dailyMinutesGoal, setDailyMinutesGoal] = useState(data.goals.dailyMinutesGoal);
  const [weeklyPracticeGoal, setWeeklyPracticeGoal] = useState(data.goals.weeklyPracticeGoal);
  const [monthlyTopicsGoal, setMonthlyTopicsGoal] = useState(data.goals.monthlyTopicsGoal);

  const summary = useMemo(() => {
    let completed = 0;
    let inProgress = 0;
    let notStarted = 0;
    let totalPassedModes = 0;

    ALL_TOPICS.forEach((t) => {
      const b = getTopicBreakdown(t);
      if (b.status === 'completed') completed++;
      else if (b.status === 'in_progress') inProgress++;
      else notStarted++;
      totalPassedModes += b.passedPracticeModesCount;
    });

    const learnedVocab = Object.keys(data.vocabSrs).length;
    const masteredVocab = Object.values(data.vocabSrs).filter((v) => v.status === 'mastered').length;
    const practiceRate = Math.round((totalPassedModes / (ALL_TOPICS.length * 6)) * 100);
    const avgScore =
      data.practiceAttempts.length > 0
        ? Math.round(
            data.practiceAttempts.reduce((acc, a) => acc + a.score, 0) / data.practiceAttempts.length
          )
        : 0;

    return {
      completed,
      inProgress,
      notStarted,
      learnedVocab,
      masteredVocab,
      practiceRate,
      avgScore,
    };
  }, [data, getTopicBreakdown]);

  // Last 7 days bar data
  const last7Days = useMemo(() => {
    const arr = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = getTodayKey(d);
      const log = data.dailyLogs[key];
      arr.push({
        label: d.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric' }),
        minutes: Math.round(log?.minutesStudied || 0),
        vocab: log?.vocabReviewed || 0,
        practices: log?.practicesCompleted || 0,
      });
    }
    return arr;
  }, [data.dailyLogs]);

  const maxMinutes = Math.max(data.goals.dailyMinutesGoal, ...last7Days.map((d) => d.minutes), 10);

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoals({
      dailyVocabGoal: Math.max(1, Number(dailyVocabGoal)),
      dailyMinutesGoal: Math.max(5, Number(dailyMinutesGoal)),
      weeklyPracticeGoal: Math.max(1, Number(weeklyPracticeGoal)),
      monthlyTopicsGoal: Math.max(1, Number(monthlyTopicsGoal)),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          Progress Tracking & Learning Goals
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Theo dõi toàn diện tiến độ Topic, vốn từ vựng ghi nhớ, điểm luyện tập trung bình và chuỗi ngày học.
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Topics Hoàn thành
          </p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {summary.completed} / {ALL_TOPICS.length}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Đang học: {summary.inProgress} • Chưa học: {summary.notStarted}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <BookA className="w-4 h-4 text-indigo-500" /> Từ vựng ghi nhớ
          </p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {summary.masteredVocab} / {ALL_VOCAB.length}
          </p>
          <p className="text-xs text-slate-400 mt-1">Đã tiếp xúc: {summary.learnedVocab} từ</p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-violet-500" /> Điểm TB & Tỷ lệ Practice
          </p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {data.practiceAttempts.length > 0 ? `${summary.avgScore}%` : '—'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Đạt chuẩn chế độ: {summary.practiceRate}% ({data.practiceAttempts.length} lượt)
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <Flame className="w-4 h-4 text-amber-500" /> Learning Streak & Thời gian
          </p>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-white mt-2">
            {data.streakCount} ngày
          </p>
          <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Tổng {Math.floor(data.totalStudySeconds / 60)} phút học
          </p>
        </Card>
      </div>

      {/* Study Consistency Heatmap */}
      <StudyHeatmap dailyLogs={data.dailyLogs} streakCount={data.streakCount} weeks={16} />

      {/* 7-Day Activity Chart + Learning Goals Editor */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Hoạt động 7 ngày gần nhất</h2>
            <p className="text-xs text-slate-500">Số phút học thực tế mỗi ngày so với mục tiêu ({data.goals.dailyMinutesGoal} phút/ngày)</p>
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {last7Days.map((day, i) => {
              const hPct = Math.max(6, Math.round((day.minutes / maxMinutes) * 100));
              const metGoal = day.minutes >= data.goals.dailyMinutesGoal;
              return (
                <div key={i} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="text-[11px] font-semibold text-slate-500">{day.minutes}p</span>
                  <div className="w-full max-w-[38px] bg-slate-100 dark:bg-slate-800 rounded-xl h-28 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-xl transition-all ${
                        metGoal ? 'bg-emerald-500' : 'bg-indigo-500'
                      }`}
                      style={{ height: `${hPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500 text-center">{day.label}</span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Learning Goals Form */}
        <Card className="p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2 mb-4">
            <Target className="w-4 h-4 text-indigo-500" /> Thiết lập Mục tiêu học
          </h2>
          <form onSubmit={handleSaveGoals} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Số từ mới / ôn mỗi ngày
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={dailyVocabGoal}
                onChange={(e) => setDailyVocabGoal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Số phút học mỗi ngày
              </label>
              <input
                type="number"
                min={5}
                max={240}
                value={dailyMinutesGoal}
                onChange={(e) => setDailyMinutesGoal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Số bài Practice mỗi tuần
              </label>
              <input
                type="number"
                min={1}
                max={50}
                value={weeklyPracticeGoal}
                onChange={(e) => setWeeklyPracticeGoal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Số Topic hoàn thành mỗi tháng
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={monthlyTopicsGoal}
                onChange={(e) => setMonthlyTopicsGoal(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" /> Lưu mục tiêu
            </button>
          </form>
        </Card>
      </div>

      {/* Topic-by-Topic Breakdown */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Tiến độ chi tiết từng Topic</h2>
        <div className="space-y-3">
          {ALL_TOPICS.map((t) => {
            const b = getTopicBreakdown(t);
            return (
              <div
                key={t.id}
                onClick={() => navigate(`/topics/${t.slug}`)}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 cursor-pointer transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{t.title}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Từ thuộc: {b.vocabMasteredCount}/{t.vocabulary.length} • Ngữ pháp: {b.grammarCompletedCount}/{t.grammar.length} • Practice đạt ≥70%: {b.passedPracticeModesCount}/6 • Hội thoại: {b.conversationCompletedCount}/{t.conversations.length}
                  </p>
                </div>
                <div className="w-full sm:w-36 shrink-0">
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-400">Hoàn thành</span>
                    <span className="font-bold">{b.completionPercent}%</span>
                  </div>
                  <ProgressBar value={b.completionPercent} size="sm" color={b.status === 'completed' ? 'emerald' : 'indigo'} />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Recent Practice Attempts */}
      {data.practiceAttempts.length > 0 && (
        <Card className="p-6 space-y-3">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Lịch sử luyện tập gần đây</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs uppercase text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Topic</th>
                  <th className="py-2 pr-4">Chế độ</th>
                  <th className="py-2 pr-4">Kết quả</th>
                  <th className="py-2">Thời điểm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.practiceAttempts.slice(0, 12).map((att) => {
                  const topic = ALL_TOPICS.find((t) => t.id === att.topicId);
                  return (
                    <tr key={att.id}>
                      <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                        {topic?.title || att.topicId}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant="indigo">{att.mode}</Badge>
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge variant={att.score >= 70 ? 'emerald' : 'amber'}>
                          {att.score}% ({att.correctCount}/{att.totalCount})
                        </Badge>
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {new Date(att.createdAt).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
