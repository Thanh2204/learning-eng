import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Map,
  Award,
  BookA,
  GraduationCap,
  Dumbbell,
  MessageSquareText,
  Headphones,
  NotebookPen,
  BarChart3,
  Sparkles,
  Settings,
  Search,
  Bell,
  Sun,
  Moon,
  Menu,
  X,
  Flame,
  LogOut,
  Bookmark,
  PenTool,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTheme } from '../../context/ThemeContext';
import { ALL_IELTS_TOPICS } from '../../data';
import { GlobalSearchModal } from './GlobalSearchModal';
import { ToastContainer } from '../ui/CommonUI';

interface NavItem {
  to: string;
  label: string;
  icon: React.FC<{ className?: string }>;
  badge?: number | string;
  badgeTone?: 'amber' | 'rose';
}

export const AppLayout: React.FC = () => {
  const { data, dueReviewVocab, logout } = useApp();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Ctrl+K shortcut for Global Search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const navGroups: { title: string; items: NavItem[] }[] = [
    {
      title: 'Tổng quan & Lộ trình',
      items: [
        { to: '/', label: 'Dashboard', icon: LayoutDashboard },
        { to: '/roadmap', label: 'General & IT Roadmap', icon: Map },
        { to: '/ielts', label: 'IELTS Hub', icon: Award, badge: String(ALL_IELTS_TOPICS.length), badgeTone: 'rose' },
      ],
    },
    {
      title: 'Kỹ năng & Luyện tập',
      items: [
        { to: '/vocabulary', label: 'Vocabulary', icon: BookA },
        { to: '/grammar', label: 'Grammar', icon: GraduationCap },
        { to: '/practice', label: 'Practice', icon: Dumbbell },
        { to: '/conversation', label: 'Conversation', icon: MessageSquareText },
        { to: '/shadowing', label: 'Shadowing', icon: Headphones },
        { to: '/studio', label: 'Speaking & Writing', icon: PenTool },
        {
          to: '/review',
          label: 'Smart Review',
          icon: Sparkles,
          badge: dueReviewVocab.length > 0 ? dueReviewVocab.length : undefined,
          badgeTone: 'amber',
        },
      ],
    },
    {
      title: 'Cá nhân',
      items: [
        { to: '/notebook', label: 'My Notebook', icon: NotebookPen },
        { to: '/progress', label: 'Progress', icon: BarChart3 },
        { to: '/settings', label: 'Cài đặt & AI Key', icon: Settings },
      ],
    },
  ];

  const renderSidebarLinks = (onNavigate?: () => void) => (
    <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
      {navGroups.map((group) => (
        <div key={group.title} className="space-y-1">
          <p className="px-3.5 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            {group.title}
          </p>
          {group.items.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span
                    className={`px-2 py-0.5 text-[11px] font-semibold rounded-full ${
                      item.badgeTone === 'rose'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-900/60 dark:text-rose-200'
                        : 'bg-amber-100 text-amber-800 dark:bg-amber-900/70 dark:text-amber-200'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const initials = (data.profile?.displayName || 'U')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 sticky top-0 h-screen">
        <div
          onClick={() => navigate('/')}
          className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-200/80 dark:border-slate-800 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center text-white font-bold shadow-sm">
            EP
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white leading-tight">EngPath Pro</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">A2 → IELTS & IT/QA</p>
          </div>
        </div>
        {renderSidebarLinks()}
        <div className="p-3 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/50">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-500" />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                Streak: {data.streakCount} ngày
              </span>
            </div>
            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
              {Math.floor(data.totalStudySeconds / 60)}p học
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full flex flex-col shadow-2xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-500 flex items-center justify-center text-white font-bold text-sm">
                  EP
                </div>
                <span className="font-bold text-slate-900 dark:text-white">EngPath Pro</span>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderSidebarLinks(() => setMobileMenuOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="h-16 sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Mở menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center justify-between gap-2 w-full max-w-md px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200/70 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 text-sm transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-4 h-4 shrink-0" />
                <span className="truncate">Tìm kiếm Topic, từ vựng, ngữ pháp...</span>
              </span>
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'dark' ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
              aria-label={theme === 'dark' ? 'Chuyển sang Giao diện Sáng' : 'Chuyển sang Giao diện Tối'}
              className="p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>

            {/* Notifications Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                className="relative p-2.5 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Thông báo học tập"
              >
                <Bell className="w-[18px] h-[18px]" />
                {dueReviewVocab.length > 0 && (
                  <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-amber-500" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-4 z-40">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white mb-2">Nhắc nhở học tập</p>
                  <div className="space-y-2.5 text-sm">
                    <div
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/review');
                      }}
                      className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/40 cursor-pointer hover:bg-amber-100/70 dark:hover:bg-amber-950/60"
                    >
                      <p className="font-medium text-amber-900 dark:text-amber-200">
                        Daily Review: {dueReviewVocab.length} từ cần ôn
                      </p>
                      <p className="text-xs text-amber-700 dark:text-amber-300/80 mt-0.5">
                        {dueReviewVocab.length > 0
                          ? 'Ôn ngay theo thuật toán Spaced Repetition để nhớ lâu.'
                          : 'Tuyệt vời! Bạn chưa có từ tồn đọng cần ôn hôm nay.'}
                      </p>
                    </div>
                    <div
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/notebook');
                      }}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                    >
                      <Bookmark className="w-4 h-4 text-indigo-500 shrink-0" />
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {data.bookmarks.length} mục đã Bookmark
                        </p>
                        <p className="text-xs text-slate-500">Xem lại các mục quan trọng bạn đã lưu</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen((p) => !p);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                  {initials}
                </div>
                <span className="hidden sm:block text-sm font-medium text-slate-800 dark:text-slate-100 max-w-[120px] truncate">
                  {data.profile?.displayName}
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-2 z-40">
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {data.profile?.displayName}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{data.profile?.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      navigate('/settings');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 mt-1 rounded-xl text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Settings className="w-4 h-4" /> Cài đặt & Sao lưu
                  </button>
                  <button
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="w-4 h-4" /> Đăng xuất
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ToastContainer />
    </div>
  );
};
