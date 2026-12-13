import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  NotebookPen,
  Plus,
  Search,
  Download,
  Trash2,
  Bookmark,
  ExternalLink,
  X,
} from 'lucide-react';
import { ALL_TOPICS, ALL_VOCAB } from '../data';
import { useApp } from '../context/AppContext';
import { Badge, Card, EmptyState, SpeakButton } from '../components/ui/CommonUI';

export const NotebookPage: React.FC = () => {
  const {
    data,
    addNotebookEntry,
    updateNotebookEntry,
    deleteNotebookEntry,
    toggleBookmark,
    notify,
  } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'notebook' | 'bookmarks'>('notebook');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [word, setWord] = useState('');
  const [ipa, setIpa] = useState('');
  const [pos, setPos] = useState('noun');
  const [meaningVi, setMeaningVi] = useState('');
  const [exampleEn, setExampleEn] = useState('');
  const [personalNote, setPersonalNote] = useState('');
  const [tagsText, setTagsText] = useState('');

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data.notebook;
    return data.notebook.filter(
      (n) =>
        n.word.toLowerCase().includes(q) ||
        n.meaningVi.toLowerCase().includes(q) ||
        n.personalNote.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [data.notebook, search]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim() || !meaningVi.trim()) return;
    addNotebookEntry({
      word: word.trim(),
      ipa: ipa.trim(),
      partOfSpeech: pos,
      meaningVi: meaningVi.trim(),
      exampleEn: exampleEn.trim(),
      personalNote: personalNote.trim(),
      tags: tagsText
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setWord('');
    setIpa('');
    setPos('noun');
    setMeaningVi('');
    setExampleEn('');
    setPersonalNote('');
    setTagsText('');
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    if (data.notebook.length === 0) {
      notify('Sổ từ vựng đang trống, chưa có dữ liệu để xuất.', 'warning');
      return;
    }
    const headers = ['Word', 'IPA', 'Part of Speech', 'Meaning (VI)', 'Example', 'Personal Note', 'Tags'];
    const escape = (v: string) => `"${(v || '').replace(/"/g, '""')}"`;
    const rows = data.notebook.map((n) =>
      [
        n.word,
        n.ipa,
        n.partOfSpeech,
        n.meaningVi,
        n.exampleEn,
        n.personalNote,
        n.tags.join('; '),
      ]
        .map(escape)
        .join(',')
    );
    const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engpath-vocabulary-notebook-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Đã xuất Sổ từ vựng ra file CSV!', 'success');
  };

  const handleExportAnki = () => {
    const cleanField = (s: string) => (s || '').replace(/\t/g, ' ').replace(/\r?\n/g, '<br>');
    let lines: string[] = [];

    if (data.notebook.length > 0) {
      lines = data.notebook.map((n) => {
        const front = `${n.word}${n.ipa ? ` <small>${n.ipa}</small>` : ''} <i>(${n.partOfSpeech})</i>`;
        const backParts = [
          `<b>${n.meaningVi}</b>`,
          n.exampleEn ? `Ex: ${n.exampleEn}` : '',
          n.personalNote ? `Note: ${n.personalNote}` : '',
        ].filter(Boolean);
        const tags = n.tags.map((t) => t.replace(/\s+/g, '_')).join(' ');
        return `${cleanField(front)}\t${cleanField(backParts.join('<br>'))}\t${cleanField(tags)}`;
      });
    } else {
      const srsIds = Object.keys(data.vocabSrs);
      const source = srsIds.length > 0 ? ALL_VOCAB.filter((v) => srsIds.includes(v.id)) : ALL_VOCAB.slice(0, 50);
      lines = source.map((v) => {
        const front = `${v.word} <small>${v.ipa}</small> <i>(${v.partOfSpeech})</i>`;
        const back = `<b>${v.meaningVi}</b><br>${v.definitionEn}<br>Ex: ${v.exampleEn}`;
        const tag = v.groupName.replace(/\s+/g, '_');
        return `${cleanField(front)}\t${cleanField(back)}\t${cleanField(tag)}`;
      });
    }

    const header = '#separator:tab\n#html:true\n#columns:Front\tBack\tTags\n';
    const blob = new Blob(['\uFEFF' + header + lines.join('\n')], {
      type: 'text/tab-separated-values;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engpath-anki-deck-${new Date().toISOString().slice(0, 10)}.tsv`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Đã xuất ${lines.length} thẻ Flashcard định dạng Anki (.tsv)!`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">
            My Vocabulary Notebook & Bookmarks
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Lưu trữ từ vựng cá nhân, thêm ghi chú riêng, xuất file CSV và quản lý các nội dung đã đánh dấu.
          </p>
        </div>

        <div className="flex items-center gap-2 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl w-fit">
          <button
            onClick={() => setTab('notebook')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
              tab === 'notebook' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sổ từ vựng ({data.notebook.length})
          </button>
          <button
            onClick={() => setTab('bookmarks')}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold ${
              tab === 'bookmarks' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Bookmarks ({data.bookmarks.length})
          </button>
        </div>
      </div>

      {tab === 'notebook' ? (
        <div className="space-y-4">
          {/* Toolbar */}
          <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo từ, nghĩa tiếng Việt, ghi chú hoặc tag..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleExportAnki}
                className="px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-indigo-100 dark:hover:bg-indigo-900/50"
                title="Xuất file TSV nhập trực tiếp vào phần mềm Anki"
              >
                <Download className="w-3.5 h-3.5" /> Xuất Anki (.tsv)
              </button>
              <button
                onClick={handleExportCsv}
                className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" /> Xuất CSV
              </button>
              <button
                onClick={() => setModalOpen(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Thêm từ mới
              </button>
            </div>
          </Card>

          {filteredEntries.length === 0 ? (
            <EmptyState
              icon={<NotebookPen className="w-6 h-6" />}
              title="Sổ từ vựng cá nhân đang trống"
              description="Nhấn nút 'Sổ từ' ở bất kỳ từ vựng nào trong bài học hoặc thêm từ vựng mới của riêng bạn tại đây."
              action={
                <button
                  onClick={() => setModalOpen(true)}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Thêm từ đầu tiên
                </button>
              }
            />
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredEntries.map((entry) => (
                <Card key={entry.id} className="p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">{entry.word}</h3>
                        {entry.ipa && <span className="text-xs font-mono text-slate-400">{entry.ipa}</span>}
                        <Badge variant="indigo">{entry.partOfSpeech}</Badge>
                      </div>
                      <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 mt-1">
                        {entry.meaningVi}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <SpeakButton text={entry.word} />
                      <button
                        onClick={() => deleteNotebookEntry(entry.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {entry.exampleEn && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/70 p-3 rounded-xl">
                      “{entry.exampleEn}”
                    </p>
                  )}

                  <div>
                    <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                      Ghi chú cá nhân
                    </label>
                    <input
                      type="text"
                      value={entry.personalNote}
                      onChange={(e) => updateNotebookEntry(entry.id, { personalNote: e.target.value })}
                      placeholder="Thêm ghi chú cách nhớ hoặc ngữ cảnh công việc..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>

                  {entry.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {entry.tags.map((t) => (
                        <Badge key={t} variant="slate">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      ) : data.bookmarks.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="w-6 h-6" />}
          title="Chưa có nội dung nào được Bookmark"
          description="Nhấn biểu tượng Bookmark ở bất kỳ Topic, từ vựng, điểm ngữ pháp, ví dụ hay hội thoại nào để xem lại nhanh tại đây."
        />
      ) : (
        <div className="space-y-3">
          {data.bookmarks.map((bm) => {
            const topic = ALL_TOPICS.find((t) => t.id === bm.topicId);
            const tabMap: Record<typeof bm.itemType, string> = {
              topic: 'overview',
              vocab: 'vocabulary',
              grammar: 'grammar',
              example: 'examples',
              conversation: 'conversation',
            };
            return (
              <Card key={bm.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="indigo">{bm.itemType}</Badge>
                    {topic && <span className="text-xs text-slate-400">{topic.title}</span>}
                  </div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white mt-1 truncate">{bm.title}</p>
                  {bm.subtitle && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{bm.subtitle}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {topic && (
                    <button
                      onClick={() => navigate(`/topics/${topic.slug}?tab=${tabMap[bm.itemType]}`)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1"
                    >
                      Mở <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() =>
                      toggleBookmark({
                        itemType: bm.itemType,
                        itemId: bm.itemId,
                        topicId: bm.topicId,
                        title: bm.title,
                        subtitle: bm.subtitle,
                      })
                    }
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500"
                    title="Bỏ lưu"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Word Modal */}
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
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Thêm từ vựng cá nhân</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Từ / Cụm từ tiếng Anh *</label>
                  <input
                    required
                    value={word}
                    onChange={(e) => setWord(e.target.value)}
                    placeholder="Ví dụ: hotfix"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Phiên âm IPA</label>
                  <input
                    value={ipa}
                    onChange={(e) => setIpa(e.target.value)}
                    placeholder="/ˈhɒt.fɪks/"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Loại từ</label>
                  <select
                    value={pos}
                    onChange={(e) => setPos(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  >
                    <option value="noun">noun</option>
                    <option value="verb">verb</option>
                    <option value="adjective">adjective</option>
                    <option value="adverb">adverb</option>
                    <option value="phrase">phrase</option>
                    <option value="idiom">idiom</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-semibold mb-1">Nghĩa tiếng Việt *</label>
                  <input
                    required
                    value={meaningVi}
                    onChange={(e) => setMeaningVi(e.target.value)}
                    placeholder="Bản vá lỗi khẩn cấp trên production"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Ví dụ tiếng Anh</label>
                <input
                  value={exampleEn}
                  onChange={(e) => setExampleEn(e.target.value)}
                  placeholder="We deployed a hotfix to resolve the checkout crash."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Ghi chú cá nhân</label>
                <input
                  value={personalNote}
                  onChange={(e) => setPersonalNote(e.target.value)}
                  placeholder="Hay dùng trong Release / DevOps"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tags (cách nhau bởi dấu phẩy)</label>
                <input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="QA, Release, IT"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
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
                  Lưu vào Sổ từ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
