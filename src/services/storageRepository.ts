import {
  PersistedUserData,
  PracticeMode,
  ShadowingVideo,
  Topic,
  TopicStatus,
  UserTopicProgress,
} from '../types';
import { CURATED_SHADOWING_VIDEOS, SHADOWING_SEED_VERSION } from '../data/shadowingSeed';

const STORAGE_KEY = 'engpath_pro_user_data_v1';
const ACCOUNTS_KEY = 'engpath_pro_accounts_v1';

export function mergeCuratedShadowingVideos(
  existing: ShadowingVideo[],
  targetTopicId?: string
): { merged: ShadowingVideo[]; addedCount: number } {
  const candidates = targetTopicId
    ? CURATED_SHADOWING_VIDEOS.filter((v) => v.topicId === targetTopicId)
    : CURATED_SHADOWING_VIDEOS;

  const existingIds = new Set(existing.map((v) => v.id));
  const existingKeys = new Set(existing.map((v) => `${v.topicId}::${v.url.trim()}`));

  const toAdd: ShadowingVideo[] = [];
  for (const vid of candidates) {
    const key = `${vid.topicId}::${vid.url.trim()}`;
    if (!existingIds.has(vid.id) && !existingKeys.has(key)) {
      toAdd.push({ ...vid });
    }
  }

  if (toAdd.length === 0) {
    return { merged: existing, addedCount: 0 };
  }

  return {
    merged: [...existing, ...toAdd],
    addedCount: toAdd.length,
  };
}

export interface StoredAccount {
  id: string;
  email: string;
  displayName: string;
  passwordHash: string;
  createdAt: string;
}

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDefaultUserData(): PersistedUserData {
  return {
    profile: null,
    goals: {
      dailyVocabGoal: 10,
      dailyMinutesGoal: 25,
      weeklyPracticeGoal: 8,
      monthlyTopicsGoal: 4,
    },
    settings: {
      speechVoiceLang: 'en-US',
      speechRate: 1.0,
      aiProvider: 'local',
      aiApiKey: '',
    },
    topicProgress: {},
    vocabSrs: {},
    practiceAttempts: [],
    shadowingVideos: CURATED_SHADOWING_VIDEOS.map((v) => ({ ...v })),
    shadowingSeedVersion: SHADOWING_SEED_VERSION,
    videoNotes: {},
    notebook: [],
    topicNotes: {},
    bookmarks: [],
    dailyLogs: {},
    streakCount: 0,
    lastStudyDate: null,
    totalStudySeconds: 0,
  };
}

export function loadUserData(): PersistedUserData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultUserData();
    const parsed = JSON.parse(raw) as Partial<PersistedUserData>;
    const defaults = createDefaultUserData();

    const parsedVideos = Array.isArray(parsed.shadowingVideos) ? parsed.shadowingVideos : [];
    const needsShadowingSeed = (parsed.shadowingSeedVersion || 0) < SHADOWING_SEED_VERSION;
    const shadowingVideos = needsShadowingSeed
      ? mergeCuratedShadowingVideos(parsedVideos).merged
      : parsedVideos;

    return {
      ...defaults,
      ...parsed,
      shadowingVideos,
      shadowingSeedVersion: Math.max(parsed.shadowingSeedVersion || 0, SHADOWING_SEED_VERSION),
      goals: { ...defaults.goals, ...(parsed.goals || {}) },
      settings: { ...defaults.settings, ...(parsed.settings || {}) },
    };
  } catch {
    return createDefaultUserData();
  }
}

export function saveUserData(data: PersistedUserData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota issues
  }
}

export function loadAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as StoredAccount[]) : [];
  } catch {
    return [];
  }
}

export function saveAccounts(accounts: StoredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export function simpleHash(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return String(hash);
}

/**
 * Strict mastery-based Topic Completion calculator.
 * A topic is ONLY marked 'completed' when:
 *  1. >= 70% vocabulary mastered
 *  2. >= 1 grammar point mini-quiz completed
 *  3. >= 3 practice modes passed with score >= 70%
 *  4. >= 1 real-life conversation / role-play completed
 */
export interface TopicCompletionBreakdown {
  vocabMasteredCount: number;
  vocabTargetCount: number;
  vocabDone: boolean;
  grammarCompletedCount: number;
  grammarTargetCount: number;
  grammarDone: boolean;
  passedPracticeModesCount: number;
  practiceTargetCount: number;
  practiceDone: boolean;
  conversationCompletedCount: number;
  conversationTargetCount: number;
  conversationDone: boolean;
  completionPercent: number;
  status: TopicStatus;
}

export function evaluateTopicCompletion(
  topic: Topic,
  progress?: UserTopicProgress
): TopicCompletionBreakdown {
  const totalVocab = topic.vocabulary.length;
  const vocabTargetCount = Math.max(1, Math.ceil(totalVocab * 0.7));
  const vocabMasteredCount = progress?.vocabMasteredIds.length || 0;
  const vocabDone = vocabMasteredCount >= vocabTargetCount;

  const grammarTargetCount = Math.min(1, topic.grammar.length);
  const grammarCompletedCount = progress?.grammarCompletedIds.length || 0;
  const grammarDone = grammarCompletedCount >= grammarTargetCount;

  const practiceTargetCount = 3;
  const bestScores = progress?.practiceBestScores || {};
  const passedPracticeModesCount = (Object.keys(bestScores) as PracticeMode[]).filter(
    (mode) => (bestScores[mode] || 0) >= 70
  ).length;
  const practiceDone = passedPracticeModesCount >= practiceTargetCount;

  const conversationTargetCount = 1;
  const conversationCompletedCount = progress?.completedConversationIds.length || 0;
  const conversationDone = conversationCompletedCount >= conversationTargetCount;

  // Weighted progress percentage (25% each pillar)
  const vocabPct = Math.min(1, vocabMasteredCount / vocabTargetCount) * 25;
  const grammarPct = grammarTargetCount > 0 ? Math.min(1, grammarCompletedCount / grammarTargetCount) * 25 : 25;
  const practicePct = Math.min(1, passedPracticeModesCount / practiceTargetCount) * 25;
  const convPct = Math.min(1, conversationCompletedCount / conversationTargetCount) * 25;
  const completionPercent = Math.round(vocabPct + grammarPct + practicePct + convPct);

  const hasAnyActivity =
    vocabMasteredCount > 0 ||
    grammarCompletedCount > 0 ||
    Object.keys(bestScores).length > 0 ||
    conversationCompletedCount > 0;

  let status: TopicStatus = 'not_started';
  if (vocabDone && grammarDone && practiceDone && conversationDone) {
    status = 'completed';
  } else if (hasAnyActivity || progress?.status === 'in_progress') {
    status = 'in_progress';
  }

  return {
    vocabMasteredCount,
    vocabTargetCount,
    vocabDone,
    grammarCompletedCount,
    grammarTargetCount,
    grammarDone,
    passedPracticeModesCount,
    practiceTargetCount,
    practiceDone,
    conversationCompletedCount,
    conversationTargetCount,
    conversationDone,
    completionPercent,
    status,
  };
}

export function updateStreakState(
  currentStreak: number,
  lastStudyDate: string | null,
  todayKey: string = getTodayKey()
): { streakCount: number; lastStudyDate: string } {
  if (lastStudyDate === todayKey) {
    return { streakCount: Math.max(1, currentStreak), lastStudyDate: todayKey };
  }

  if (lastStudyDate) {
    const prev = new Date(lastStudyDate + 'T00:00:00');
    const curr = new Date(todayKey + 'T00:00:00');
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / (24 * 60 * 60 * 1000));
    if (diffDays === 1) {
      return { streakCount: currentStreak + 1, lastStudyDate: todayKey };
    }
  }

  return { streakCount: 1, lastStudyDate: todayKey };
}

export function parseYouTubeId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    if (parsed.hostname.includes('youtu.be')) {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id.length === 11 ? id : null;
    }
    if (parsed.hostname.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v && v.length === 11) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && parts[1]?.length === 11) {
        return parts[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}
