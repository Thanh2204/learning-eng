import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  RotateCcw,
  NotebookPen,
  ArrowRight,
  GraduationCap,
  Dumbbell,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { ALL_CONVERSATIONS, ALL_GRAMMAR, ALL_TOPICS, ALL_VOCAB } from '../data';
import { useApp } from '../context/AppContext';
import { PracticeMode } from '../types';
import { Badge, Card, SpeakButton } from '../components/ui/CommonUI';
import { ShadowingSection } from '../components/shadowing/ShadowingSection';

// ============================================================================
// Vocabulary Hub
// ============================================================================
export const VocabularyHubPage: React.FC = () => {
  const { data, toggleVocabMastered, toggleVocabNeedReview, saveVocabToNotebook } = useApp();
  const [query, setQuery] = useState('');
  const [topicFilter, setTopicFilter] = useState('all');
  const [visibleCount, setVisibleCount] = useState(36);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ALL_VOCAB.filter((v) => {
      if (topicFilter !== 'all' && v.topicId !== topicFilter) return false;
      if (!q) return true;
      return (
        v.word.toLowerCase().includes(q) ||
        v.meaningVi.toLowerCase().includes(q) ||
        v.groupName.toLowerCase().includes(q)
      );
    });
  }, [query, topicFilter]);

  const displayed = filtered.slice(0, visibleCount);
  const remaining = filtered.length - displayed.length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Vocabulary Library</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Toàn bộ {ALL_VOCAB.length} từ vựng và cụm từ giao tiếp – IT/QA kèm phiên âm IPA, audio phát âm và collocations.
        </p>
      </div>

      <Card className="p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(36);
            }}
            placeholder="Tìm từ vựng tiếng Anh hoặc nghĩa tiếng Việt..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <select
          value={topicFilter}
          onChange={(e) => {
            setTopicFilter(e.target.value);
            setVisibleCount(36);
          }}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
        >
          <option value="all">Tất cả Topics ({ALL_TOPICS.length})</option>
          {ALL_TOPICS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
      </Card>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayed.map((v) => {
          const topic = ALL_TOPICS.find((t) => t.id === v.topicId);
          const isMastered = Boolean(data.topicProgress[v.topicId]?.vocabMasteredIds.includes(v.id));
          const needReview = Boolean(data.vocabSrs[v.id]?.needReview);

          return (
            <Card key={v.id} className="p-4 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">{v.word}</h3>
                    <p className="text-xs font-mono text-slate-400">{v.ipa}</p>
                  </div>
                  <SpeakButton text={v.word} />
                </div>
                <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-1.5">
                  {v.meaningVi}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2">
                  “{v.exampleEn}”
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  <Badge variant="slate">{v.partOfSpeech}</Badge>
                  {topic && <Badge variant="indigo">{topic.title}</Badge>}
                  {v.sourceTag && <Badge variant="rose">{v.sourceTag}</Badge>}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-1">
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => toggleVocabMastered(v.topicId, v.id, !isMastered)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                      isMastered
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3 h-3" /> {isMastered ? 'Thuộc' : 'Đánh dấu'}
                  </button>
                  <button
                    onClick={() => toggleVocabNeedReview(v.topicId, v.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                      needReview
                        ? 'bg-amber-500 text-white'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" /> Ôn
                  </button>
                </div>
                <button
                  onClick={() => saveVocabToNotebook(v)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Lưu vào Sổ từ vựng"
                >
                  <NotebookPen className="w-4 h-4" />
                </button>
              </div>
            </Card>
          );
        })}
      </div>

      {remaining > 0 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + 36)}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
          >
            Xem thêm từ vựng ({remaining} từ còn lại)
          </button>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Grammar Hub
// ============================================================================
export const GrammarHubPage: React.FC = () => {
  const { data } = useApp();
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <GraduationCap className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          Practical Grammar Guide
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Tổng hợp ngữ pháp ứng dụng theo từng chủ đề, ngắn gọn, tập trung vào lỗi hay sai và bài tập áp dụng ngay.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {ALL_GRAMMAR.map((g) => {
          const done = Boolean(data.topicProgress[g.topicId]?.grammarCompletedIds.includes(g.id));
          return (
            <Card
              key={g.id}
              onClick={() => navigate(`/topics/${g.topicSlug}?tab=grammar`)}
              className="p-5 flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="indigo">{g.topicTitle}</Badge>
                  {done && <Badge variant="emerald">Đã hoàn thành</Badge>}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">{g.title}</h3>
                <p className="mt-2 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 font-mono text-xs text-indigo-700 dark:text-indigo-300">
                  {g.formula}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">{g.usageVi}</p>
              </div>
              <div className="flex items-center justify-between pt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <span>{g.examples.length} ví dụ • {g.miniExercises.length} bài tập nhanh</span>
                <span className="inline-flex items-center gap-1">
                  Học ngay <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// Practice Hub
// ============================================================================
export const PracticeHubPage: React.FC = () => {
  const { data } = useApp();
  const navigate = useNavigate();

  const modes: { id: PracticeMode; label: string }[] = [
    { id: 'flashcards', label: 'Flashcards' },
    { id: 'fill_blank', label: 'Fill Blanks' },
    { id: 'listening', label: 'Listening' },
    { id: 'sentence_order', label: 'Ordering' },
    { id: 'multiple_choice', label: 'Quiz' },
    { id: 'translation', label: 'Translation' },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Dumbbell className="w-6 h-6 text-amber-500" />
          Practice Arena
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Chọn nhanh Topic và chế độ luyện tập bạn muốn rèn hôm nay. Đạt từ 70% trở lên để hoàn thành mỗi chế độ.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {ALL_TOPICS.map((t) => {
          const best = data.topicProgress[t.id]?.practiceBestScores || {};
          return (
            <Card key={t.id} className="p-5 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">{t.title}</h3>
                  <p className="text-xs text-slate-500">{t.viTitle}</p>
                </div>
                <button
                  onClick={() => navigate(`/topics/${t.slug}?tab=practice`)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0"
                >
                  Mở đầy đủ
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {modes.map((m) => {
                  const score = best[m.id];
                  return (
                    <button
                      key={m.id}
                      onClick={() => navigate(`/topics/${t.slug}?tab=practice&mode=${m.id}`)}
                      className={`px-2.5 py-2 rounded-xl border text-left transition-colors ${
                        score !== undefined && score >= 70
                          ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                          : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                        {m.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {score !== undefined ? `Best: ${score}%` : 'Chưa làm'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// Conversation Hub
// ============================================================================
export const ConversationHubPage: React.FC = () => {
  const { data } = useApp();
  const navigate = useNavigate();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <MessageSquareText className="w-6 h-6 text-violet-500" />
          Real-life Conversations & AI Role-play
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          {ALL_CONVERSATIONS.length} tình huống giao tiếp thực tế từ đời sống, công sở đến QA/Testing — kèm chế độ Role-play AI và tổng kết lỗi cuối buổi.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {ALL_CONVERSATIONS.map((c) => {
          const done = Boolean(data.topicProgress[c.topicId]?.completedConversationIds.includes(c.id));
          return (
            <Card
              key={c.id}
              onClick={() => navigate(`/topics/${c.topicSlug}?tab=conversation`)}
              className="p-5 flex flex-col justify-between space-y-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="violet">{c.topicTitle}</Badge>
                  {done ? (
                    <Badge variant="emerald">Đã thực hành</Badge>
                  ) : (
                    <Badge variant="slate">Role-play Ready</Badge>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white mt-2">{c.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{c.situationVi}</p>
              </div>
              <div className="flex items-center justify-between pt-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                <span className="inline-flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> Vai: {c.roleplay.userRole} ↔ {c.roleplay.partnerName}
                </span>
                <span className="inline-flex items-center gap-1">
                  Luyện ngay <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// Shadowing Hub
// ============================================================================
export const ShadowingHubPage: React.FC = () => {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Shadowing Library</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Thư viện video YouTube ngắn chuẩn phát âm (BBC Learning English, TED-Ed, British Council, IT/QA & Shadowing) đã tích hợp sẵn cho toàn bộ {ALL_TOPICS.length} Topics — bạn có thể lọc, luyện nhại trực tiếp hoặc bổ sung thêm link của riêng mình.
        </p>
      </div>
      <ShadowingSection />
    </div>
  );
};
