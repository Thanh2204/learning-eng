import React, { useState } from 'react';
import {
  Settings,
  Volume2,
  Bot,
  Download,
  Upload,
  Trash2,
  Database,
  Save,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { speechService } from '../services/speechService';
import { Card } from '../components/ui/CommonUI';

export const SettingsPage: React.FC = () => {
  const { data, updateSettings, exportUserDataJson, importUserDataJson, resetProgress, notify } = useApp();

  const [lang, setLang] = useState(data.settings.speechVoiceLang);
  const [rate, setRate] = useState(data.settings.speechRate);
  const [aiProvider, setAiProvider] = useState(data.settings.aiProvider);
  const [aiApiKey, setAiApiKey] = useState(data.settings.aiApiKey);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      speechVoiceLang: lang,
      speechRate: rate,
      aiProvider,
      aiApiKey: aiApiKey.trim(),
    });
  };

  const handleExportBackup = () => {
    const json = exportUserDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `engpath-pro-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Đã tải xuống file sao lưu dữ liệu học tập!', 'success');
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importUserDataJson(String(reader.result || ''));
      if (!res.ok && res.error) notify(res.error, 'error');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          Cài đặt Hệ thống & AI Role-play
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Tùy chỉnh giọng phát âm, bộ máy AI Role-play và sao lưu / khôi phục dữ liệu cá nhân.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5">
        {/* Speech Settings */}
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-indigo-500" /> Giọng đọc & Tốc độ Phát âm (TTS)
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Giọng tiếng Anh mặc định
              </label>
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value as 'en-US' | 'en-GB')}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm"
              >
                <option value="en-US">English (US — Mỹ)</option>
                <option value="en-GB">English (UK — Anh)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Tốc độ đọc mặc định: {rate}x
              </label>
              <input
                type="range"
                min={0.75}
                max={1.25}
                step={0.05}
                value={rate}
                onChange={(e) => setRate(Number(e.target.value))}
                className="w-full accent-indigo-600 mt-2"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              speechService.speak(
                'Hello! Welcome to EngPath Pro. Let us practice natural English communication today.',
                { lang, rate }
              )
            }
            className="px-3.5 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold"
          >
            Nghe thử giọng đọc
          </button>
        </Card>

        {/* AI Role-play Settings */}
        <Card className="p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bot className="w-4 h-4 text-violet-500" /> Cấu hình AI Role-play
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Mặc định sử dụng <strong>Smart Local Coach</strong> (chạy ngay không cần API key). Nếu bạn muốn hội thoại mở hoàn toàn bằng LLM, bạn có thể nhập API Key cá nhân (chỉ lưu cục bộ trên trình duyệt của bạn).
          </p>

          <div className="grid sm:grid-cols-3 gap-2.5">
            {(
              [
                { id: 'local', label: 'Smart Local Coach', sub: 'Miễn phí, chạy ngay' },
                { id: 'gemini', label: 'Google Gemini API', sub: 'Tùy chọn (BYOK)' },
                { id: 'openai', label: 'OpenAI API', sub: 'Tùy chọn (BYOK)' },
              ] as const
            ).map((opt) => (
              <button
                type="button"
                key={opt.id}
                onClick={() => setAiProvider(opt.id)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  aiProvider === opt.id
                    ? 'border-indigo-600 bg-indigo-50/80 dark:bg-indigo-950/50'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <p className="text-xs font-bold text-slate-900 dark:text-white">{opt.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</p>
              </button>
            ))}
          </div>

          {aiProvider !== 'local' && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                {aiProvider === 'gemini' ? 'Gemini API Key' : 'OpenAI API Key'}
              </label>
              <input
                type="password"
                value={aiApiKey}
                onChange={(e) => setAiApiKey(e.target.value)}
                placeholder={aiProvider === 'gemini' ? 'AIza...' : 'sk-...'}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm font-mono"
              />
            </div>
          )}

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold inline-flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> Lưu cài đặt
          </button>
        </Card>
      </form>

      {/* Data Backup & Supabase Architecture Info */}
      <Card className="p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Database className="w-4 h-4 text-emerald-500" /> Sao lưu dữ liệu & Sẵn sàng Supabase
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Bạn có thể xuất toàn bộ tiến độ, lịch ôn SM-2, Sổ từ vựng và danh sách video Shadowing ra file JSON để chuyển máy hoặc sao lưu. Lược đồ PostgreSQL + RLS đầy đủ đã sẵn sàng trong thư mục <code>supabase/schema.sql</code>.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" /> Xuất file sao lưu (.json)
          </button>

          <label className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
            <Upload className="w-4 h-4" /> Khôi phục từ file (.json)
            <input type="file" accept="application/json" onChange={handleImportBackup} className="hidden" />
          </label>
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Đặt lại toàn bộ tiến độ học tập
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900">
              <span className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                Bạn chắc chắn muốn xóa toàn bộ tiến độ, điểm số, sổ từ và video đã lưu?
              </span>
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold"
              >
                Xác nhận xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 text-xs font-semibold"
              >
                Hủy
              </button>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};
