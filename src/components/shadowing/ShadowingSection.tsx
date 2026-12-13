import React, { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Youtube,
  ExternalLink,
  CheckCircle2,
  Heart,
  Trash2,
  Edit3,
  Play,
  X,
  Headphones,
  Search,
  RotateCcw,
} from 'lucide-react';
import { ShadowingDifficulty, ShadowingVideo } from '../../types';
import { ALL_TOPICS } from '../../data';
import { useApp } from '../../context/AppContext';
import { mergeCuratedShadowingVideos, parseYouTubeId } from '../../services/storageRepository';
import { Badge, Card, EmptyState } from '../ui/CommonUI';
import { ShadowingProPlayer } from './ShadowingProPlayer';

interface ShadowingSectionProps {
  topicId?: string; // If omitted, manages across all topics
}

const PAGE_SIZE = 24;

export const ShadowingSection: React.FC<ShadowingSectionProps> = ({ topicId }) => {
  const {
    data,
    addShadowingVideo,
    updateShadowingVideo,
    deleteShadowingVideo,
    restoreCuratedShadowingVideos,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | ShadowingDifficulty>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'watched' | 'unwatched' | 'favorite'>('all');
  const [topicFilter, setTopicFilter] = useState<string>(topicId || 'all');
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const studioRef = React.useRef<HTMLDivElement>(null);

  const activeStudioVideo = useMemo(
    () => data.shadowingVideos.find((v) => v.id === playingId) || null,
    [data.shadowingVideos, playingId]
  );

  const handleOpenStudio = (id: string) => {
    setPlayingId(id);
    window.setTimeout(() => {
      studioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const [formTitle, setFormTitle] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formDiff, setFormDiff] = useState<ShadowingDifficulty>('Intermediate');
  const [formTopicId, setFormTopicId] = useState(topicId || ALL_TOPICS[0].id);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [topicId, topicFilter, difficultyFilter, statusFilter, searchQuery]);

  const activeScopeTopicId = topicId || (topicFilter !== 'all' ? topicFilter : undefined);

  const missingCuratedCount = useMemo(() => {
    return mergeCuratedShadowingVideos(data.shadowingVideos, activeScopeTopicId).addedCount;
  }, [data.shadowingVideos, activeScopeTopicId]);

  const videos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.shadowingVideos.filter((v) => {
      if (topicId && v.topicId !== topicId) return false;
      if (!topicId && topicFilter !== 'all' && v.topicId !== topicFilter) return false;
      if (difficultyFilter !== 'all' && v.difficulty !== difficultyFilter) return false;
      if (statusFilter === 'watched' && !v.isWatched) return false;
      if (statusFilter === 'unwatched' && v.isWatched) return false;
      if (statusFilter === 'favorite' && !v.isFavorite) return false;
      if (q) {
        const topicTitle = ALL_TOPICS.find((t) => t.id === v.topicId)?.title.toLowerCase() || '';
        const matches =
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          topicTitle.includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [data.shadowingVideos, topicId, topicFilter, difficultyFilter, statusFilter, searchQuery]);

  const watchedInScope = useMemo(() => videos.filter((v) => v.isWatched).length, [videos]);
  const displayedVideos = !topicId ? videos.slice(0, visibleCount) : videos;
  const remainingCount = videos.length - displayedVideos.length;

  const openAddModal = () => {
    setEditingId(null);
    setFormTitle('');
    setFormUrl('');
    setFormDesc('');
    setFormDiff('Intermediate');
    setFormTopicId(topicId || ALL_TOPICS[0].id);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (v: ShadowingVideo) => {
    setEditingId(v.id);
    setFormTitle(v.title);
    setFormUrl(v.url);
    setFormDesc(v.description);
    setFormDiff(v.difficulty);
    setFormTopicId(v.topicId);
    setFormError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!formTitle.trim() || !formUrl.trim()) {
      setFormError('Vui lòng nhập tiêu đề và đường dẫn video hợp lệ.');
      return;
    }
    try {
      new URL(formUrl.trim());
    } catch {
      setFormError('Link video chưa đúng định dạng URL (cần bắt đầu bằng https://...).');
      return;
    }

    if (editingId) {
      updateShadowingVideo(editingId, {
        title: formTitle.trim(),
        url: formUrl.trim(),
        description: formDesc.trim(),
        difficulty: formDiff,
        topicId: formTopicId,
      });
    } else {
      addShadowingVideo({
        title: formTitle.trim(),
        url: formUrl.trim(),
        description: formDesc.trim(),
        difficulty: formDiff,
        topicId: formTopicId,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Info + Add Bar */}
      <Card className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Headphones className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Shadowing Resources Manager
            </h3>
            <Badge variant="indigo">{videos.length} video</Badge>
            <Badge variant="emerald">{watchedInScope} đã xem</Badge>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            Mỗi Topic đã được chọn lọc sẵn 3–4 video YouTube ngắn, dễ nghe và phù hợp luyện nhại phát âm (BBC Learning English, TED-Ed, British Council, kênh IT/QA & Shadowing). Bạn có thể phát trực tiếp ngay tại đây, đánh dấu đã xem/yêu thích hoặc tự thêm link video riêng.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {missingCuratedCount > 0 && (
            <button
              onClick={() => restoreCuratedShadowingVideos(activeScopeTopicId)}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Khôi phục gợi ý ({missingCuratedCount})
            </button>
          )}
          <button
            onClick={openAddModal}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm"
          >
            <Plus className="w-4 h-4" /> Thêm link video
          </button>
        </div>
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm tiêu đề video, kênh YouTube..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {!topicId && (
          <select
            value={topicFilter}
            onChange={(e) => setTopicFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
          >
            <option value="all">Tất cả Topics ({ALL_TOPICS.length})</option>
            {ALL_TOPICS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        )}

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value as typeof difficultyFilter)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
        >
          <option value="all">Mọi trình độ</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium"
        >
          <option value="all">Mọi trạng thái</option>
          <option value="unwatched">Chưa xem</option>
          <option value="watched">Đã xem</option>
          <option value="favorite">Yêu thích</option>
        </select>
      </div>

      {/* Active Shadowing Pro Studio */}
      {activeStudioVideo && (
        <div ref={studioRef} className="scroll-mt-20">
          <ShadowingProPlayer
            video={activeStudioVideo}
            topicTitle={ALL_TOPICS.find((t) => t.id === activeStudioVideo.topicId)?.title}
            onClose={() => setPlayingId(null)}
          />
        </div>
      )}

      {/* Video List */}
      {videos.length === 0 ? (
        <EmptyState
          icon={<Youtube className="w-6 h-6" />}
          title="Không tìm thấy video Shadowing phù hợp"
          description="Thử thay đổi bộ lọc, khôi phục danh sách video gợi ý hoặc tự bổ sung link YouTube của riêng bạn."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2">
              {missingCuratedCount > 0 && (
                <button
                  onClick={() => restoreCuratedShadowingVideos(activeScopeTopicId)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold inline-flex items-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" /> Khôi phục {missingCuratedCount} video gợi ý
                </button>
              )}
              <button
                onClick={openAddModal}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Thêm video mới
              </button>
            </div>
          }
        />
      ) : (
        <div className="space-y-5">
          <div className="grid md:grid-cols-2 gap-4">
            {displayedVideos.map((v) => {
              const ytId = parseYouTubeId(v.url);
              const topic = ALL_TOPICS.find((t) => t.id === v.topicId);
              const isPlaying = playingId === v.id;
              const noteCount = data.videoNotes?.[v.id]?.length || 0;

              return (
                <Card
                  key={v.id}
                  className={`overflow-hidden flex flex-col justify-between transition-all ${
                    isPlaying ? 'ring-2 ring-indigo-500' : ''
                  }`}
                >
                  <div>
                    {/* Video Preview */}
                    {ytId ? (
                      <div
                        onClick={() => handleOpenStudio(v.id)}
                        className="relative aspect-video w-full bg-slate-900 cursor-pointer group overflow-hidden"
                      >
                        <img
                          src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                          alt={v.title}
                          loading="lazy"
                          className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/40 transition-colors">
                          <div className="w-12 h-12 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg">
                            <Play className="w-5 h-5 fill-current ml-0.5" />
                          </div>
                        </div>
                        <div className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-black/70 text-white text-[11px] font-semibold backdrop-blur-sm">
                          {isPlaying ? 'Đang mở trong Studio' : 'Mở Shadowing Studio'}
                        </div>
                      </div>
                    ) : (
                      <div className="px-5 pt-5">
                        <a
                          href={v.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Mở nguồn video ngoài
                        </a>
                      </div>
                    )}

                    {/* Details */}
                    <div className="p-5 space-y-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge
                          variant={
                            v.difficulty === 'Beginner'
                              ? 'emerald'
                              : v.difficulty === 'Intermediate'
                              ? 'indigo'
                              : 'violet'
                          }
                        >
                          {v.difficulty}
                        </Badge>
                        {!topicId && topic && <Badge variant="slate">{topic.title}</Badge>}
                        {v.isWatched && <Badge variant="emerald">Đã xem</Badge>}
                        {noteCount > 0 && <Badge variant="amber">{noteCount} ghi chú</Badge>}
                      </div>

                      <h4 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                        {v.title}
                      </h4>
                      {v.description && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                          {v.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => updateShadowingVideo(v.id, { isWatched: !v.isWatched })}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                          v.isWatched
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/50'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {v.isWatched ? 'Đã xem' : 'Đánh dấu xem'}
                      </button>

                      <button
                        onClick={() => updateShadowingVideo(v.id, { isFavorite: !v.isFavorite })}
                        className={`p-1.5 rounded-lg transition-colors ${
                          v.isFavorite
                            ? 'text-rose-500 bg-rose-50 dark:bg-rose-950/50'
                            : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title="Yêu thích"
                      >
                        <Heart
                          className="w-4 h-4"
                          fill={v.isFavorite ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <a
                        href={v.url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Mở link gốc"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                      <button
                        onClick={() => openEditModal(v)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Chỉnh sửa"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => deleteShadowingVideo(v.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {remainingCount > 0 && (
            <div className="flex justify-center pt-2">
              <button
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-sm"
              >
                Xem thêm video ({remainingCount} còn lại)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Video Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingId ? 'Chỉnh sửa video Shadowing' : 'Thêm video Shadowing mới'}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {!topicId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Topic áp dụng
                  </label>
                  <select
                    value={formTopicId}
                    onChange={(e) => setFormTopicId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    {ALL_TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} — {t.viTitle}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Tiêu đề video *
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Ví dụ: How to run an effective Daily Stand-up in English"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Link YouTube hoặc URL video *
                </label>
                <input
                  type="url"
                  value={formUrl}
                  onChange={(e) => setFormUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Trình độ phù hợp
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Beginner', 'Intermediate', 'Advanced'] as ShadowingDifficulty[]).map((d) => (
                    <button
                      type="button"
                      key={d}
                      onClick={() => setFormDiff(d)}
                      className={`py-2 rounded-xl border text-xs font-semibold transition-colors ${
                        formDiff === d
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Mô tả ngắn / ghi chú luyện tập
                </label>
                <textarea
                  rows={2}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Ví dụ: Giọng Anh-Mỹ rõ ràng, tập trung ngữ điệu câu hỏi lịch sự (01:20 - 03:45)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {formError && (
                <p className="text-xs text-rose-600 dark:text-rose-400">{formError}</p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                  {editingId ? 'Lưu thay đổi' : 'Thêm vào thư viện'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
