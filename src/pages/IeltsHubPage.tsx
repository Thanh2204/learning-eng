import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookMarked,
  BookA,
  Clock,
  GraduationCap,
  MessageSquare,
  ArrowRight,
  CheckCircle2,
  Layers,
  Search,
} from 'lucide-react';
import {
  ALL_IELTS_TOPICS,
  CAMBRIDGE_BOOK_TOPICS,
  IELTS_THEMATIC_TOPICS,
} from '../data';
import { useApp } from '../context/AppContext';
import { Topic, TopicStatus } from '../types';
import { Badge, Card, ProgressBar, StatusBadge } from '../components/ui/CommonUI';

type IeltsSection = 'all' | 'topics' | 'cambridge_book';
type UnitRange = 'all' | '1-5' | '6-10' | '11-15' | '16-20' | '21-25';

export const IeltsHubPage: React.FC = () => {
  const { getTopicBreakdown } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialSec = (searchParams.get('section') as IeltsSection) || 'all';
  const [section, setSection] = useState<IeltsSection>(
    initialSec === 'topics' || initialSec === 'cambridge_book' ? initialSec : 'all'
  );
  const [unitRange, setUnitRange] = useState<UnitRange>('all');
  const [statusFilter, setStatusFilter] = useState<TopicStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const switchSection = (next: IeltsSection) => {
    setSection(next);
    if (next === 'all') setSearchParams({});
    else setSearchParams({ section: next });
  };

  const stats = useMemo(() => {
    const totalVocab = ALL_IELTS_TOPICS.reduce((sum, t) => sum + t.vocabulary.length, 0);
    const completedThematic = IELTS_THEMATIC_TOPICS.filter(
      (t) => getTopicBreakdown(t).status === 'completed'
    ).length;
    const completedBook = CAMBRIDGE_BOOK_TOPICS.filter(
      (t) => getTopicBreakdown(t).status === 'completed'
    ).length;
    const bookAvg = Math.round(
      CAMBRIDGE_BOOK_TOPICS.reduce((sum, t) => sum + getTopicBreakdown(t).completionPercent, 0) /
        Math.max(1, CAMBRIDGE_BOOK_TOPICS.length)
    );
    const thematicAvg = Math.round(
      IELTS_THEMATIC_TOPICS.reduce((sum, t) => sum + getTopicBreakdown(t).completionPercent, 0) /
        Math.max(1, IELTS_THEMATIC_TOPICS.length)
    );
    return { totalVocab, completedThematic, completedBook, bookAvg, thematicAvg };
  }, [getTopicBreakdown]);

  const filterList = (list: Topic[]) => {
    const q = searchQuery.trim().toLowerCase();
    return list.filter((t) => {
      if (statusFilter !== 'all' && getTopicBreakdown(t).status !== statusFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !t.viTitle.toLowerCase().includes(q) &&
        !t.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  };

  const visibleThematic = useMemo(
    () => filterList(IELTS_THEMATIC_TOPICS),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [statusFilter, searchQuery]
  );

  const visibleBookUnits = useMemo(() => {
    return filterList(CAMBRIDGE_BOOK_TOPICS).filter((t) => {
      if (unitRange === '1-5') return t.orderIndex >= 1 && t.orderIndex <= 5;
      if (unitRange === '6-10') return t.orderIndex >= 6 && t.orderIndex <= 10;
      if (unitRange === '11-15') return t.orderIndex >= 11 && t.orderIndex <= 15;
      if (unitRange === '16-20') return t.orderIndex >= 16 && t.orderIndex <= 20;
      if (unitRange === '21-25') return t.orderIndex >= 21 && t.orderIndex <= 25;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, searchQuery, unitRange]);

  const renderTopicCard = (topic: Topic, accent: 'rose' | 'amber') => {
    const b = getTopicBreakdown(topic);
    return (
      <Card
        key={topic.id}
        onClick={() => navigate(`/topics/${topic.slug}`)}
        className="p-5 flex flex-col justify-between group"
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <Badge variant={accent}>
                {accent === 'amber'
                  ? `Cambridge Book • Unit ${topic.orderIndex}`
                  : `IELTS Topic ${topic.orderIndex} • Band 6.5–8.0+`}
              </Badge>
              <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors mt-2">
                {topic.title}
              </h3>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                {topic.viTitle}
              </p>
            </div>
            <StatusBadge status={b.status} />
          </div>

          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-3 line-clamp-2">
            {topic.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 mt-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> ~{topic.estimatedMinutes}p
            </span>
            <span className="inline-flex items-center gap-1">
              <BookA className="w-3.5 h-3.5" /> {topic.vocabulary.length} từ
            </span>
            <span className="inline-flex items-center gap-1">
              <GraduationCap className="w-3.5 h-3.5" /> {topic.grammar.length} ngữ pháp
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5" /> Speaking Role-play
            </span>
          </div>
        </div>

        <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-500">Tiến độ hoàn thành</span>
            <span className="font-bold text-slate-800 dark:text-slate-200">{b.completionPercent}%</span>
          </div>
          <ProgressBar
            value={b.completionPercent}
            color={b.status === 'completed' ? 'emerald' : accent === 'amber' ? 'amber' : 'indigo'}
            size="sm"
          />
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-slate-500 flex items-center gap-1">
              {b.status === 'completed' ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Đã hoàn thành
                </>
              ) : (
                `Từ thuộc: ${b.vocabMasteredCount}/${topic.vocabulary.length} • Practice: ${b.passedPracticeModesCount}/3`
              )}
            </span>
            <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
              Vào học <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* IELTS Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-rose-600 via-indigo-700 to-violet-700 text-white p-6 sm:p-8 shadow-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-3">
              <Award className="w-3.5 h-3.5 text-amber-300" />
              <span>Chuyên mục IELTS Độc lập • Band 6.5 → 8.5</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              IELTS Mastery Hub
            </h1>
            <p className="mt-2 text-sm text-indigo-100 leading-relaxed">
              Tách biệt hoàn toàn thành 2 phân hệ rõ ràng: <strong>IELTS theo Chủ đề</strong> (Speaking Part 1–3 & Writing Task 2) và <strong>Trọn bộ sách Cambridge Vocabulary for IELTS (Unit 1 → Unit 25 — Pauline Cullen)</strong> với tổng cộng <strong>{ALL_IELTS_TOPICS.length} bài học</strong> & <strong>{stats.totalVocab} từ học thuật + collocations</strong>.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 shrink-0">
            <div className="p-4 rounded-2xl bg-white/15 backdrop-blur-sm min-w-[145px]">
              <p className="text-[11px] text-indigo-100">IELTS theo Chủ đề</p>
              <p className="text-xl font-extrabold mt-0.5">
                {stats.completedThematic}/{IELTS_THEMATIC_TOPICS.length}
              </p>
              <p className="text-[11px] text-indigo-100 mt-1">Tiến độ: {stats.thematicAvg}%</p>
            </div>
            <div className="p-4 rounded-2xl bg-white/15 backdrop-blur-sm min-w-[145px]">
              <p className="text-[11px] text-indigo-100">Sách Cambridge (25U)</p>
              <p className="text-xl font-extrabold mt-0.5">
                {stats.completedBook}/{CAMBRIDGE_BOOK_TOPICS.length}
              </p>
              <p className="text-[11px] text-indigo-100 mt-1">Tiến độ: {stats.bookAvg}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Sub-module Switcher + Search + Status Filter */}
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => switchSection('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              section === 'all'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Tất cả IELTS ({ALL_IELTS_TOPICS.length})
          </button>
          <button
            onClick={() => switchSection('topics')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              section === 'topics'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Award className="w-3.5 h-3.5" /> IELTS theo Chủ đề ({IELTS_THEMATIC_TOPICS.length})
          </button>
          <button
            onClick={() => switchSection('cambridge_book')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              section === 'cambridge_book'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" /> Sách Cambridge Vocab for IELTS (Unit 1–25)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm Unit hoặc chủ đề IELTS..."
              className="w-48 sm:w-56 pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as TopicStatus | 'all')}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium"
          >
            <option value="all">Mọi trạng thái</option>
            <option value="not_started">Not Started</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>
      </Card>

      {/* Section 1: IELTS Thematic Topics */}
      {(section === 'all' || section === 'topics') && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="rose">Phân hệ 1 • IELTS Thematic</Badge>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  IELTS theo Chủ đề Trọng tâm (Band 6.5–8.0+)
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                6 chủ đề xuất hiện dày đặc nhất trong đề IELTS 2025–2026 (18–19 từ/chủ đề kèm nguồn Cambridge IELTS 17–19 & English Collocations in Use).
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500 shrink-0">
              {stats.completedThematic}/{IELTS_THEMATIC_TOPICS.length} hoàn thành
            </span>
          </div>

          {visibleThematic.length === 0 ? (
            <p className="text-sm text-slate-500 italic py-4">Không có chủ đề nào khớp bộ lọc.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {visibleThematic.map((t) => renderTopicCard(t, 'rose'))}
            </div>
          )}
        </section>
      )}

      {/* Section 2: Cambridge Vocabulary for IELTS (Unit 1 -> Unit 20) */}
      {(section === 'all' || section === 'cambridge_book') && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="amber">Phân hệ 2 • Sách IELTS Chuẩn</Badge>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Cambridge Vocabulary for IELTS — Trọn bộ Unit 1 → Unit 25
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                Bám sát trọn bộ 25 Units của tác giả Pauline Cullen (Cambridge University Press) với đầy đủ Wordlist (~50 từ/Unit cho Units 1–20 + 5 Units Language Building & Writing Task 1–2), bẫy ngữ pháp, 6 chế độ luyện tập và IELTS Speaking Role-play.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500 shrink-0">
              {stats.completedBook}/{CAMBRIDGE_BOOK_TOPICS.length} Units hoàn thành
            </span>
          </div>

          {/* Book Unit Part Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `Tất cả ${CAMBRIDGE_BOOK_TOPICS.length} Units` },
                { id: '1-5', label: 'Units 1–5: Family, Health & Study' },
                { id: '6-10', label: 'Units 6–10: Language, History, Nature & Space' },
                { id: '11-15', label: 'Units 11–15: Design, IT, Global & Green' },
                { id: '16-20', label: 'Units 16–20: Energy, Business, Law, Media & Arts' },
                { id: '21-25', label: 'Units 21–25: Language Building & Writing Task 1–2' },
              ] as const
            ).map((r) => (
              <button
                key={r.id}
                onClick={() => setUnitRange(r.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  unitRange === r.id
                    ? 'bg-amber-600 text-white'
                    : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-400'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {visibleBookUnits.length === 0 ? (
            <p className="text-sm text-slate-500 italic py-4">Không có Unit nào khớp bộ lọc.</p>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {visibleBookUnits.map((t) => renderTopicCard(t, 'amber'))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
