import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  AppSettings,
  BookmarkItem,
  LearningGoals,
  NotebookEntry,
  PersistedUserData,
  PracticeMode,
  ShadowingVideo,
  SrsRating,
  Topic,
  UserProfile,
  UserTopicProgress,
  VideoTimestampNote,
  VocabSrsRecord,
  VocabularyItem,
} from '../types';
import {
  createDefaultUserData,
  evaluateTopicCompletion,
  getTodayKey,
  loadAccounts,
  loadUserData,
  mergeCuratedShadowingVideos,
  saveAccounts,
  saveUserData,
  simpleHash,
  TopicCompletionBreakdown,
  updateStreakState,
} from '../services/storageRepository';
import { SHADOWING_SEED_VERSION } from '../data/shadowingSeed';
import {
  calculateNextSrs,
  createInitialSrsRecord,
  isDifficultWord,
  isDueForReview,
} from '../services/srsEngine';
import { ALL_TOPICS, ALL_VOCAB, getTopicById } from '../data';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface AppContextValue {
  data: PersistedUserData;
  isAuthenticated: boolean;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
  // Auth
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (displayName: string, email: string, password: string) => { ok: boolean; error?: string };
  continueAsGuest: (displayName?: string) => void;
  logout: () => void;
  // Topic & Progress
  getTopicBreakdown: (topic: Topic) => TopicCompletionBreakdown;
  markTopicVisited: (topicId: string) => void;
  toggleVocabMastered: (topicId: string, vocabId: string, mastered: boolean) => void;
  toggleVocabFavorite: (topicId: string, vocabId: string) => void;
  toggleVocabNeedReview: (topicId: string, vocabId: string, needReview?: boolean) => void;
  rateVocabSrs: (topicId: string, vocabId: string, rating: SrsRating) => void;
  markGrammarCompleted: (topicId: string, grammarId: string) => void;
  recordPracticeAttempt: (
    topicId: string,
    mode: PracticeMode,
    correctCount: number,
    totalCount: number,
    durationSeconds: number,
    wrongVocabIds?: string[]
  ) => void;
  markConversationCompleted: (topicId: string, conversationId: string) => void;
  // Smart Review computed
  dueReviewVocab: { vocab: VocabularyItem; srs: VocabSrsRecord }[];
  difficultVocab: { vocab: VocabularyItem; srs: VocabSrsRecord }[];
  // Shadowing
  addShadowingVideo: (video: Omit<ShadowingVideo, 'id' | 'createdAt' | 'isWatched' | 'isFavorite'>) => void;
  updateShadowingVideo: (id: string, patch: Partial<ShadowingVideo>) => void;
  deleteShadowingVideo: (id: string) => void;
  restoreCuratedShadowingVideos: (topicId?: string) => void;
  addVideoNote: (videoId: string, timestampSeconds: number, text: string) => void;
  deleteVideoNote: (videoId: string, noteId: string) => void;
  logQuickStudyActivity: (minutesDelta?: number, vocabDelta?: number, practiceDelta?: number) => void;
  // Notebook
  addNotebookEntry: (entry: Omit<NotebookEntry, 'id' | 'createdAt'>) => void;
  saveVocabToNotebook: (vocab: VocabularyItem) => void;
  updateNotebookEntry: (id: string, patch: Partial<NotebookEntry>) => void;
  deleteNotebookEntry: (id: string) => void;
  // Notes & Bookmarks
  saveTopicNote: (topicId: string, content: string) => void;
  toggleBookmark: (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => void;
  isBookmarked: (itemType: BookmarkItem['itemType'], itemId: string) => boolean;
  // Goals & Settings & Backup
  updateGoals: (goals: Partial<LearningGoals>) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  exportUserDataJson: () => string;
  importUserDataJson: (jsonText: string) => { ok: boolean; error?: string };
  resetProgress: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PersistedUserData>(() => loadUserData());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Persist changes
  useEffect(() => {
    saveUserData(data);
  }, [data]);

  // Passive active-study timer: increments every 30s when tab is visible and authenticated
  useEffect(() => {
    if (!data.profile) return;
    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const today = getTodayKey();
      setData((prev) => {
        if (!prev.profile) return prev;
        const currentLog = prev.dailyLogs[today] || {
          date: today,
          minutesStudied: 0,
          vocabReviewed: 0,
          practicesCompleted: 0,
        };
        const nextTotal = prev.totalStudySeconds + 30;
        return {
          ...prev,
          totalStudySeconds: nextTotal,
          dailyLogs: {
            ...prev.dailyLogs,
            [today]: {
              ...currentLog,
              minutesStudied: +(currentLog.minutesStudied + 0.5).toFixed(1),
            },
          },
        };
      });
    }, 30000);

    return () => window.clearInterval(interval);
  }, [data.profile]);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const touchActivity = (prev: PersistedUserData, vocabDelta = 0, practiceDelta = 0): PersistedUserData => {
    const today = getTodayKey();
    const streak = updateStreakState(prev.streakCount, prev.lastStudyDate, today);
    const existingLog = prev.dailyLogs[today] || {
      date: today,
      minutesStudied: 0,
      vocabReviewed: 0,
      practicesCompleted: 0,
    };
    return {
      ...prev,
      streakCount: streak.streakCount,
      lastStudyDate: streak.lastStudyDate,
      dailyLogs: {
        ...prev.dailyLogs,
        [today]: {
          ...existingLog,
          vocabReviewed: existingLog.vocabReviewed + vocabDelta,
          practicesCompleted: existingLog.practicesCompleted + practiceDelta,
        },
      },
    };
  };

  const syncTopicProgressRecord = (
    topicId: string,
    existing: UserTopicProgress | undefined,
    updater: (cur: UserTopicProgress) => UserTopicProgress
  ): UserTopicProgress => {
    const base: UserTopicProgress = existing || {
      topicId,
      status: 'in_progress',
      vocabMasteredIds: [],
      grammarCompletedIds: [],
      practiceBestScores: {},
      completedConversationIds: [],
      completionPercent: 0,
      lastStudiedAt: new Date().toISOString(),
    };
    const next = updater({ ...base, lastStudiedAt: new Date().toISOString() });
    const topic = getTopicById(topicId);
    if (topic) {
      const breakdown = evaluateTopicCompletion(topic, next);
      next.completionPercent = breakdown.completionPercent;
      next.status = breakdown.status;
      if (breakdown.status === 'completed' && !next.completedAt) {
        next.completedAt = new Date().toISOString();
      }
    }
    return next;
  };

  // Auth methods
  const register = useCallback((displayName: string, email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();
    if (!cleanName || !cleanEmail || password.length < 4) {
      return { ok: false, error: 'Vui lòng nhập đầy đủ tên, email và mật khẩu (tối thiểu 4 ký tự).' };
    }
    const accounts = loadAccounts();
    if (accounts.some((a) => a.email === cleanEmail)) {
      return { ok: false, error: 'Email này đã được đăng ký. Vui lòng đăng nhập.' };
    }
    const newAcc = {
      id: uid('usr'),
      email: cleanEmail,
      displayName: cleanName,
      passwordHash: simpleHash(password),
      createdAt: new Date().toISOString(),
    };
    saveAccounts([...accounts, newAcc]);
    const profile: UserProfile = {
      id: newAcc.id,
      displayName: newAcc.displayName,
      email: newAcc.email,
      targetLevel: 'B1-B2',
      createdAt: newAcc.createdAt,
    };
    setData((prev) => ({ ...prev, profile }));
    return { ok: true };
  }, []);

  const login = useCallback((email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const accounts = loadAccounts();
    const found = accounts.find((a) => a.email === cleanEmail);
    if (!found || found.passwordHash !== simpleHash(password)) {
      return { ok: false, error: 'Email hoặc mật khẩu chưa chính xác.' };
    }
    const profile: UserProfile = {
      id: found.id,
      displayName: found.displayName,
      email: found.email,
      targetLevel: 'B1-B2',
      createdAt: found.createdAt,
    };
    setData((prev) => ({ ...prev, profile }));
    return { ok: true };
  }, []);

  const continueAsGuest = useCallback((displayName?: string) => {
    const profile: UserProfile = {
      id: 'local_learner',
      displayName: displayName?.trim() || 'QA Learner',
      email: 'learner@engpath.local',
      targetLevel: 'B1-B2',
      createdAt: new Date().toISOString(),
    };
    setData((prev) => ({ ...prev, profile }));
  }, []);

  const logout = useCallback(() => {
    setData((prev) => ({ ...prev, profile: null }));
  }, []);

  const getTopicBreakdown = useCallback(
    (topic: Topic) => evaluateTopicCompletion(topic, data.topicProgress[topic.id]),
    [data.topicProgress]
  );

  const markTopicVisited = useCallback((topicId: string) => {
    setData((prev) => {
      const existing = prev.topicProgress[topicId];
      if (existing) {
        return {
          ...prev,
          topicProgress: {
            ...prev.topicProgress,
            [topicId]: { ...existing, lastStudiedAt: new Date().toISOString() },
          },
        };
      }
      return {
        ...prev,
        topicProgress: {
          ...prev.topicProgress,
          [topicId]: syncTopicProgressRecord(topicId, undefined, (c) => ({
            ...c,
            status: 'in_progress',
          })),
        },
      };
    });
  }, []);

  const toggleVocabMastered = useCallback((topicId: string, vocabId: string, mastered: boolean) => {
    setData((prev) => {
      const touched = touchActivity(prev, 1, 0);
      const curSrs = touched.vocabSrs[vocabId] || createInitialSrsRecord(vocabId, topicId);
      const nextSrs = calculateNextSrs(curSrs, mastered ? 'good' : 'again');
      nextSrs.status = mastered ? 'mastered' : 'learning';
      nextSrs.needReview = !mastered;

      const nextTopicProg = syncTopicProgressRecord(topicId, touched.topicProgress[topicId], (cur) => {
        const set = new Set(cur.vocabMasteredIds);
        if (mastered) set.add(vocabId);
        else set.delete(vocabId);
        return { ...cur, vocabMasteredIds: Array.from(set) };
      });

      return {
        ...touched,
        vocabSrs: { ...touched.vocabSrs, [vocabId]: nextSrs },
        topicProgress: { ...touched.topicProgress, [topicId]: nextTopicProg },
      };
    });
  }, []);

  const toggleVocabFavorite = useCallback((topicId: string, vocabId: string) => {
    setData((prev) => {
      const curSrs = prev.vocabSrs[vocabId] || createInitialSrsRecord(vocabId, topicId);
      return {
        ...prev,
        vocabSrs: {
          ...prev.vocabSrs,
          [vocabId]: { ...curSrs, isFavorite: !curSrs.isFavorite },
        },
      };
    });
  }, []);

  const toggleVocabNeedReview = useCallback((topicId: string, vocabId: string, explicit?: boolean) => {
    setData((prev) => {
      const curSrs = prev.vocabSrs[vocabId] || createInitialSrsRecord(vocabId, topicId);
      const nextFlag = explicit !== undefined ? explicit : !curSrs.needReview;
      return {
        ...prev,
        vocabSrs: {
          ...prev.vocabSrs,
          [vocabId]: {
            ...curSrs,
            needReview: nextFlag,
            status: nextFlag ? 'learning' : curSrs.status,
          },
        },
      };
    });
  }, []);

  const rateVocabSrs = useCallback((topicId: string, vocabId: string, rating: SrsRating) => {
    setData((prev) => {
      const touched = touchActivity(prev, 1, 0);
      const curSrs = touched.vocabSrs[vocabId] || createInitialSrsRecord(vocabId, topicId);
      const nextSrs = calculateNextSrs(curSrs, rating);

      const nextTopicProg = syncTopicProgressRecord(topicId, touched.topicProgress[topicId], (cur) => {
        const set = new Set(cur.vocabMasteredIds);
        if (rating === 'good' || rating === 'easy') set.add(vocabId);
        if (rating === 'again') set.delete(vocabId);
        return { ...cur, vocabMasteredIds: Array.from(set) };
      });

      return {
        ...touched,
        vocabSrs: { ...touched.vocabSrs, [vocabId]: nextSrs },
        topicProgress: { ...touched.topicProgress, [topicId]: nextTopicProg },
      };
    });
  }, []);

  const markGrammarCompleted = useCallback((topicId: string, grammarId: string) => {
    setData((prev) => {
      const touched = touchActivity(prev, 0, 1);
      const nextTopicProg = syncTopicProgressRecord(topicId, touched.topicProgress[topicId], (cur) => {
        const set = new Set(cur.grammarCompletedIds);
        set.add(grammarId);
        return { ...cur, grammarCompletedIds: Array.from(set) };
      });
      return {
        ...touched,
        topicProgress: { ...touched.topicProgress, [topicId]: nextTopicProg },
      };
    });
    notify('Đã hoàn thành điểm ngữ pháp này!', 'success');
  }, [notify]);

  const recordPracticeAttempt = useCallback(
    (
      topicId: string,
      mode: PracticeMode,
      correctCount: number,
      totalCount: number,
      durationSeconds: number,
      wrongVocabIds: string[] = []
    ) => {
      const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
      setData((prev) => {
        const touched = touchActivity(prev, 0, 1);
        const attempt = {
          id: uid('att'),
          topicId,
          mode,
          score,
          correctCount,
          totalCount,
          durationSeconds,
          createdAt: new Date().toISOString(),
        };

        const nextSrsMap = { ...touched.vocabSrs };
        for (const vid of wrongVocabIds) {
          const base = nextSrsMap[vid] || createInitialSrsRecord(vid, topicId);
          nextSrsMap[vid] = calculateNextSrs(base, 'again');
        }

        const nextTopicProg = syncTopicProgressRecord(topicId, touched.topicProgress[topicId], (cur) => {
          const prevBest = cur.practiceBestScores[mode] ?? 0;
          return {
            ...cur,
            practiceBestScores: {
              ...cur.practiceBestScores,
              [mode]: Math.max(prevBest, score),
            },
          };
        });

        return {
          ...touched,
          vocabSrs: nextSrsMap,
          practiceAttempts: [attempt, ...touched.practiceAttempts].slice(0, 200),
          topicProgress: { ...touched.topicProgress, [topicId]: nextTopicProg },
        };
      });
    },
    []
  );

  const markConversationCompleted = useCallback((topicId: string, conversationId: string) => {
    setData((prev) => {
      const touched = touchActivity(prev, 0, 1);
      const nextTopicProg = syncTopicProgressRecord(topicId, touched.topicProgress[topicId], (cur) => {
        const set = new Set(cur.completedConversationIds);
        set.add(conversationId);
        return { ...cur, completedConversationIds: Array.from(set) };
      });
      return {
        ...touched,
        topicProgress: { ...touched.topicProgress, [topicId]: nextTopicProg },
      };
    });
    notify('Đã ghi nhận hoàn thành tình huống giao tiếp!', 'success');
  }, [notify]);

  // Smart Review lists
  const dueReviewVocab = useMemo(() => {
    const now = new Date();
    const list: { vocab: VocabularyItem; srs: VocabSrsRecord }[] = [];
    for (const vocab of ALL_VOCAB) {
      const srs = data.vocabSrs[vocab.id];
      if (srs && isDueForReview(srs, now)) {
        list.push({ vocab, srs });
      }
    }
    return list.sort((a, b) => {
      if (a.srs.needReview !== b.srs.needReview) return a.srs.needReview ? -1 : 1;
      return b.srs.lapseCount - a.srs.lapseCount;
    });
  }, [data.vocabSrs]);

  const difficultVocab = useMemo(() => {
    const list: { vocab: VocabularyItem; srs: VocabSrsRecord }[] = [];
    for (const vocab of ALL_VOCAB) {
      const srs = data.vocabSrs[vocab.id];
      if (srs && isDifficultWord(srs)) {
        list.push({ vocab, srs });
      }
    }
    return list.sort((a, b) => b.srs.lapseCount - a.srs.lapseCount || a.srs.easeFactor - b.srs.easeFactor);
  }, [data.vocabSrs]);

  // Shadowing CRUD
  const addShadowingVideo = useCallback(
    (video: Omit<ShadowingVideo, 'id' | 'createdAt' | 'isWatched' | 'isFavorite'>) => {
      const entry: ShadowingVideo = {
        ...video,
        id: uid('vid'),
        isWatched: false,
        isFavorite: false,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, shadowingVideos: [entry, ...prev.shadowingVideos] }));
      notify('Đã thêm video Shadowing vào thư viện!', 'success');
    },
    [notify]
  );

  const updateShadowingVideo = useCallback((id: string, patch: Partial<ShadowingVideo>) => {
    setData((prev) => ({
      ...prev,
      shadowingVideos: prev.shadowingVideos.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  }, []);

  const deleteShadowingVideo = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        shadowingVideos: prev.shadowingVideos.filter((v) => v.id !== id),
      }));
      notify('Đã xóa video Shadowing.', 'info');
    },
    [notify]
  );

  const restoreCuratedShadowingVideos = useCallback(
    (topicId?: string) => {
      const preview = mergeCuratedShadowingVideos(data.shadowingVideos, topicId);
      if (preview.addedCount === 0) {
        notify('Tất cả video Shadowing gợi ý đã có sẵn trong danh sách.', 'info');
        return;
      }
      setData((prev) => {
        const res = mergeCuratedShadowingVideos(prev.shadowingVideos, topicId);
        return {
          ...prev,
          shadowingVideos: res.merged,
          shadowingSeedVersion: SHADOWING_SEED_VERSION,
        };
      });
      notify(`Đã khôi phục ${preview.addedCount} video Shadowing gợi ý!`, 'success');
    },
    [data.shadowingVideos, notify]
  );

  const addVideoNote = useCallback(
    (videoId: string, timestampSeconds: number, text: string) => {
      const clean = text.trim();
      if (!clean) return;
      const entry: VideoTimestampNote = {
        id: uid('vnote'),
        videoId,
        timestampSeconds: Math.max(0, Math.floor(timestampSeconds)),
        text: clean,
        createdAt: new Date().toISOString(),
      };
      setData((prev) => {
        const current = prev.videoNotes?.[videoId] || [];
        const nextList = [...current, entry].sort((a, b) => a.timestampSeconds - b.timestampSeconds);
        return {
          ...prev,
          videoNotes: {
            ...(prev.videoNotes || {}),
            [videoId]: nextList,
          },
        };
      });
      notify('Đã lưu ghi chú tại mốc thời gian này!', 'success');
    },
    [notify]
  );

  const deleteVideoNote = useCallback((videoId: string, noteId: string) => {
    setData((prev) => {
      const current = prev.videoNotes?.[videoId] || [];
      return {
        ...prev,
        videoNotes: {
          ...(prev.videoNotes || {}),
          [videoId]: current.filter((n) => n.id !== noteId),
        },
      };
    });
  }, []);

  const logQuickStudyActivity = useCallback(
    (minutesDelta = 0, vocabDelta = 0, practiceDelta = 0) => {
      setData((prev) => {
        const touched = touchActivity(prev, vocabDelta, practiceDelta);
        if (minutesDelta <= 0) return touched;
        const today = getTodayKey();
        const existingLog = touched.dailyLogs[today] || {
          date: today,
          minutesStudied: 0,
          vocabReviewed: 0,
          practicesCompleted: 0,
        };
        return {
          ...touched,
          totalStudySeconds: touched.totalStudySeconds + Math.round(minutesDelta * 60),
          dailyLogs: {
            ...touched.dailyLogs,
            [today]: {
              ...existingLog,
              minutesStudied: +(existingLog.minutesStudied + minutesDelta).toFixed(1),
            },
          },
        };
      });
    },
    []
  );

  // Notebook CRUD
  const addNotebookEntry = useCallback(
    (entry: Omit<NotebookEntry, 'id' | 'createdAt'>) => {
      const created: NotebookEntry = {
        ...entry,
        id: uid('nb'),
        createdAt: new Date().toISOString(),
      };
      setData((prev) => ({ ...prev, notebook: [created, ...prev.notebook] }));
      notify(`Đã thêm "${entry.word}" vào Sổ từ vựng.`, 'success');
    },
    [notify]
  );

  const saveVocabToNotebook = useCallback(
    (vocab: VocabularyItem) => {
      if (data.notebook.some((n) => n.sourceVocabId === vocab.id)) {
        notify(`"${vocab.word}" đã có sẵn trong Sổ từ vựng của bạn.`, 'info');
        return;
      }
      const created: NotebookEntry = {
        id: uid('nb'),
        sourceVocabId: vocab.id,
        topicId: vocab.topicId,
        word: vocab.word,
        ipa: vocab.ipa,
        partOfSpeech: vocab.partOfSpeech,
        meaningVi: vocab.meaningVi,
        exampleEn: vocab.exampleEn,
        personalNote: vocab.collocations.length ? `Collocations: ${vocab.collocations.join(', ')}` : '',
        tags: [vocab.groupName],
        createdAt: new Date().toISOString(),
      };
      setData((prev) => {
        if (prev.notebook.some((n) => n.sourceVocabId === vocab.id)) return prev;
        return { ...prev, notebook: [created, ...prev.notebook] };
      });
      notify(`Đã lưu "${vocab.word}" vào Sổ từ vựng cá nhân!`, 'success');
    },
    [data.notebook, notify]
  );

  const updateNotebookEntry = useCallback((id: string, patch: Partial<NotebookEntry>) => {
    setData((prev) => ({
      ...prev,
      notebook: prev.notebook.map((n) => (n.id === id ? { ...n, ...patch } : n)),
    }));
  }, []);

  const deleteNotebookEntry = useCallback(
    (id: string) => {
      setData((prev) => ({ ...prev, notebook: prev.notebook.filter((n) => n.id !== id) }));
      notify('Đã xóa từ khỏi Sổ từ vựng.', 'info');
    },
    [notify]
  );

  // Notes & Bookmarks
  const saveTopicNote = useCallback((topicId: string, content: string) => {
    setData((prev) => ({
      ...prev,
      topicNotes: { ...prev.topicNotes, [topicId]: content },
    }));
  }, []);

  const toggleBookmark = useCallback(
    (item: Omit<BookmarkItem, 'id' | 'createdAt'>) => {
      const exists = data.bookmarks.find(
        (b) => b.itemType === item.itemType && b.itemId === item.itemId
      );
      if (exists) {
        setData((prev) => ({
          ...prev,
          bookmarks: prev.bookmarks.filter((b) => b.id !== exists.id),
        }));
        notify('Đã bỏ lưu Bookmark.', 'info');
      } else {
        const created: BookmarkItem = {
          ...item,
          id: uid('bm'),
          createdAt: new Date().toISOString(),
        };
        setData((prev) => ({
          ...prev,
          bookmarks: [created, ...prev.bookmarks],
        }));
        notify('Đã lưu vào Bookmark!', 'success');
      }
    },
    [data.bookmarks, notify]
  );

  const isBookmarked = useCallback(
    (itemType: BookmarkItem['itemType'], itemId: string) =>
      data.bookmarks.some((b) => b.itemType === itemType && b.itemId === itemId),
    [data.bookmarks]
  );

  // Goals, Settings, Backup
  const updateGoals = useCallback(
    (goals: Partial<LearningGoals>) => {
      setData((prev) => ({ ...prev, goals: { ...prev.goals, ...goals } }));
      notify('Đã cập nhật mục tiêu học tập!', 'success');
    },
    [notify]
  );

  const updateSettings = useCallback(
    (settings: Partial<AppSettings>) => {
      setData((prev) => ({ ...prev, settings: { ...prev.settings, ...settings } }));
      notify('Đã lưu cài đặt hệ thống.', 'success');
    },
    [notify]
  );

  const exportUserDataJson = useCallback(() => JSON.stringify(data, null, 2), [data]);

  const importUserDataJson = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PersistedUserData>;
        if (!parsed || typeof parsed !== 'object' || !('topicProgress' in parsed)) {
          return { ok: false, error: 'File sao lưu không đúng định dạng EngPath Pro.' };
        }
        const defaults = createDefaultUserData();
        const parsedVideos = Array.isArray(parsed.shadowingVideos) ? parsed.shadowingVideos : [];
        const needsShadowingSeed = (parsed.shadowingSeedVersion || 0) < SHADOWING_SEED_VERSION;
        const shadowingVideos = needsShadowingSeed
          ? mergeCuratedShadowingVideos(parsedVideos).merged
          : parsedVideos;
        setData({
          ...defaults,
          ...parsed,
          shadowingVideos,
          shadowingSeedVersion: Math.max(parsed.shadowingSeedVersion || 0, SHADOWING_SEED_VERSION),
          goals: { ...defaults.goals, ...(parsed.goals || {}) },
          settings: { ...defaults.settings, ...(parsed.settings || {}) },
        });
        notify('Đã khôi phục dữ liệu học tập thành công!', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Không thể đọc JSON. Vui lòng kiểm tra lại file.' };
      }
    },
    [notify]
  );

  const resetProgress = useCallback(() => {
    setData((prev) => ({
      ...createDefaultUserData(),
      profile: prev.profile,
      settings: prev.settings,
      goals: prev.goals,
    }));
    notify('Đã đặt lại toàn bộ tiến độ học tập.', 'warning');
  }, [notify]);

  // Keep reference to ALL_TOPICS for completeness
  void ALL_TOPICS;

  return (
    <AppContext.Provider
      value={{
        data,
        isAuthenticated: Boolean(data.profile),
        toasts,
        notify,
        dismissToast,
        login,
        register,
        continueAsGuest,
        logout,
        getTopicBreakdown,
        markTopicVisited,
        toggleVocabMastered,
        toggleVocabFavorite,
        toggleVocabNeedReview,
        rateVocabSrs,
        markGrammarCompleted,
        recordPracticeAttempt,
        markConversationCompleted,
        dueReviewVocab,
        difficultVocab,
        addShadowingVideo,
        updateShadowingVideo,
        deleteShadowingVideo,
        restoreCuratedShadowingVideos,
        addVideoNote,
        deleteVideoNote,
        logQuickStudyActivity,
        addNotebookEntry,
        saveVocabToNotebook,
        updateNotebookEntry,
        deleteNotebookEntry,
        saveTopicNote,
        toggleBookmark,
        isBookmarked,
        updateGoals,
        updateSettings,
        exportUserDataJson,
        importUserDataJson,
        resetProgress,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
