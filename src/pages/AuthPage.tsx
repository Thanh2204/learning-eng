import React, { useState } from 'react';
import { BookOpenCheck, Sparkles, ShieldCheck, ArrowRight, Layers, MessageSquare } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AuthPage: React.FC = () => {
  const { login, register, continueAsGuest } = useApp();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const res =
      mode === 'login' ? login(email, password) : register(displayName, email, password);
    if (!res.ok) {
      setError(res.error || 'Đã có lỗi xảy ra.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid lg:grid-cols-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-card overflow-hidden">
        {/* Left Value Prop */}
        <div className="p-8 sm:p-10 bg-gradient-to-br from-indigo-600 via-indigo-700 to-blue-700 text-white flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2.5 mb-8">
              <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center font-bold text-lg">
                EP
              </div>
              <div>
                <p className="font-bold text-lg leading-tight">EngPath Pro</p>
                <p className="text-xs text-indigo-100">Personal English Learning Platform</p>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold leading-snug">
              Nâng cấp tiếng Anh từ A2 lên B1–B2 cho giao tiếp & công việc IT/QA.
            </h1>
            <p className="mt-3 text-sm text-indigo-100 leading-relaxed">
              Lộ trình bài bản theo từng Topic, giải thích tiếng Việt dễ hiểu, 6 chế độ luyện tập tương tác, Role-play giao tiếp thực tế và ôn tập thông minh SM-2.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-white/15">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">2 Module Độc lập — 48 Bài học chuyên sâu</p>
                  <p className="text-xs text-indigo-100">Giao tiếp & IT/QA (A2 → B2) tách riêng với IELTS Hub (Chủ đề IELTS & trọn bộ 20 Units Cambridge Vocabulary for IELTS).</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-white/15">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Real-life Conversation & Role-play AI</p>
                  <p className="text-xs text-indigo-100">Luyện phản xạ giao tiếp không bị ngắt lời, tổng kết lỗi và gợi ý diễn đạt tự nhiên cuối buổi.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-xl bg-white/15">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">Smart Review (Spaced Repetition)</p>
                  <p className="text-xs text-indigo-100">Tự động lên lịch ôn lại từ khó, theo dõi tiến độ thực chất và Learning Streak mỗi ngày.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 flex items-center gap-2 text-xs text-indigo-100">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Dữ liệu lưu bền vững cục bộ trên thiết bị & sẵn sàng kết nối Supabase PostgreSQL.</span>
          </div>
        </div>

        {/* Right Auth Form */}
        <div className="p-8 sm:p-10 flex flex-col justify-center">
          <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'login'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                mode === 'register'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Đăng ký mới
            </button>
          </div>

          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            {mode === 'login' ? 'Chào mừng trở lại!' : 'Tạo tài khoản học tập'}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {mode === 'login'
              ? 'Tiếp tục chuỗi ngày học tiếng Anh của bạn.'
              : 'Lưu trữ tiến độ, sổ từ vựng và lịch ôn tập cá nhân.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tên hiển thị
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ví dụ: Minh Nguyễn"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Mật khẩu
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <span>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản & Bắt đầu'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-800" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 bg-white dark:bg-slate-900 text-slate-400">Hoặc vào học ngay</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => continueAsGuest('QA Learner')}
            className="w-full py-2.5 px-4 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <BookOpenCheck className="w-4 h-4" />
            <span>Bắt đầu ngay không cần đăng ký (Lưu cục bộ)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
