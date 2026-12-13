export type LevelCode = 'A2' | 'B1' | 'B1-B2' | 'IELTS B2-C1' | 'CAMBRIDGE IELTS';
export type TrackModule = 'general_it' | 'ielts_topics' | 'ielts_book';

export interface Level {
  id: string;
  slug: string;
  code: LevelCode;
  track: TrackModule;
  title: string;
  viTitle: string;
  description: string;
  badgeColor: string;
  orderIndex: number;
}

export interface VocabularyItem {
  id: string;
  topicId: string;
  groupName: string;
  word: string;
  ipa: string;
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'adverb' | 'phrase' | 'idiom';
  meaningVi: string;
  definitionEn: string;
  exampleEn: string;
  exampleVi: string;
  collocations: string[];
  synonyms?: string[];
  antonyms?: string[];
  sourceTag?: string;
}

export interface GrammarExample {
  en: string;
  vi: string;
  explanationVi: string;
}

export interface GrammarMistake {
  wrong: string;
  right: string;
  reasonVi: string;
}

export interface GrammarMiniExercise {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface GrammarPoint {
  id: string;
  topicId: string;
  title: string;
  formula: string;
  usageVi: string;
  whenToUseVi: string;
  examples: GrammarExample[];
  commonMistakes: GrammarMistake[];
  miniExercises: GrammarMiniExercise[];
}

export interface ExampleSentence {
  id: string;
  topicId: string;
  contextTag: string;
  sentenceEn: string;
  translationVi: string;
  usageNoteVi: string;
}

export type PracticeMode =
  | 'flashcards'
  | 'fill_blank'
  | 'listening'
  | 'sentence_order'
  | 'multiple_choice'
  | 'translation';

export interface FillBlankItem {
  id: string;
  sentence: string; // uses ___ for each blank
  blanks: string[]; // expected answer per blank
  acceptedAlternatives?: string[][]; // per blank
  hintVi: string;
  explanationVi: string;
}

export interface ListeningItem {
  id: string;
  title: string;
  transcript: string;
  translationVi: string;
  type: 'comprehension' | 'dictation';
  question?: string;
  options?: string[];
  correctIndex?: number;
  sentenceWithBlank?: string;
  blankAnswer?: string;
  explanationVi: string;
}

export interface SentenceOrderItem {
  id: string;
  chunks: string[];
  correctSentence: string;
  translationVi: string;
  structureNoteVi: string;
}

export interface MultipleChoiceItem {
  id: string;
  category: 'vocabulary' | 'grammar';
  question: string;
  options: string[];
  correctIndex: number;
  explanationVi: string;
}

export interface TranslationItem {
  id: string;
  vietnamese: string;
  referenceEn: string;
  acceptablePatterns: string[]; // normalized acceptable variations
  requiredKeywords: string[]; // key terms for partial/smart grading
  tipVi: string;
}

export interface TopicPracticeSet {
  fillBlanks: FillBlankItem[];
  listening: ListeningItem[];
  sentenceOrdering: SentenceOrderItem[];
  multipleChoice: MultipleChoiceItem[];
  translation: TranslationItem[];
}

export interface UsefulExpression {
  en: string;
  vi: string;
  note?: string;
}

export interface DialogueLine {
  speaker: string;
  role: string;
  textEn: string;
  textVi: string;
}

export interface RoleplayStep {
  partnerPromptEn: string;
  partnerPromptViHint: string;
  suggestedExpressions: string[];
  expectedKeywords: string[];
  idealSampleEn: string;
}

export interface RoleplayConfig {
  userRole: string;
  partnerRole: string;
  partnerName: string;
  scenarioContextEn: string;
  steps: RoleplayStep[];
}

export interface ConversationScenario {
  id: string;
  topicId: string;
  title: string;
  situationVi: string;
  objectiveVi: string;
  usefulExpressions: UsefulExpression[];
  dialogue: DialogueLine[];
  keyVocab: string[];
  speakingPrompt: {
    taskVi: string;
    guidingQuestionsEn: string[];
    sampleAnswerEn: string;
  };
  roleplay: RoleplayConfig;
}

export interface Topic {
  id: string;
  levelId: string;
  slug: string;
  title: string;
  viTitle: string;
  description: string;
  estimatedMinutes: number;
  objectives: string[];
  tags: string[];
  orderIndex: number;
  vocabulary: VocabularyItem[];
  grammar: GrammarPoint[];
  examples: ExampleSentence[];
  practice: TopicPracticeSet;
  conversations: ConversationScenario[];
}

// ============================================================================
// User State & Tracking Types
// ============================================================================

export type TopicStatus = 'not_started' | 'in_progress' | 'completed';

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  targetLevel: LevelCode;
  createdAt: string;
}

export interface LearningGoals {
  dailyVocabGoal: number;
  dailyMinutesGoal: number;
  weeklyPracticeGoal: number;
  monthlyTopicsGoal: number;
}

export interface UserTopicProgress {
  topicId: string;
  status: TopicStatus;
  vocabMasteredIds: string[];
  grammarCompletedIds: string[];
  practiceBestScores: Partial<Record<PracticeMode, number>>;
  completedConversationIds: string[];
  completionPercent: number;
  lastStudiedAt: string;
  completedAt?: string;
}

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface VocabSrsRecord {
  vocabId: string;
  topicId: string;
  status: 'new' | 'learning' | 'mastered';
  isFavorite: boolean;
  needReview: boolean;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapseCount: number;
  nextReviewAt: string; // ISO string
  lastReviewedAt?: string;
}

export interface PracticeAttempt {
  id: string;
  topicId: string;
  mode: PracticeMode;
  score: number; // 0-100
  correctCount: number;
  totalCount: number;
  durationSeconds: number;
  createdAt: string;
}

export type ShadowingDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ShadowingVideo {
  id: string;
  topicId: string;
  title: string;
  description: string;
  url: string;
  difficulty: ShadowingDifficulty;
  isWatched: boolean;
  isFavorite: boolean;
  createdAt: string;
}

export interface VideoTimestampNote {
  id: string;
  videoId: string;
  timestampSeconds: number;
  text: string;
  createdAt: string;
}

export interface NotebookEntry {
  id: string;
  sourceVocabId?: string;
  topicId?: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  exampleEn: string;
  personalNote: string;
  tags: string[];
  createdAt: string;
}

export interface BookmarkItem {
  id: string;
  itemType: 'topic' | 'vocab' | 'grammar' | 'example' | 'conversation';
  itemId: string;
  topicId: string;
  title: string;
  subtitle: string;
  createdAt: string;
}

export interface DailyActivityLog {
  date: string; // YYYY-MM-DD
  minutesStudied: number;
  vocabReviewed: number;
  practicesCompleted: number;
}

export interface AppSettings {
  speechVoiceLang: 'en-US' | 'en-GB';
  speechRate: number;
  aiProvider: 'local' | 'gemini' | 'openai';
  aiApiKey: string;
}

export interface PersistedUserData {
  profile: UserProfile | null;
  goals: LearningGoals;
  settings: AppSettings;
  topicProgress: Record<string, UserTopicProgress>;
  vocabSrs: Record<string, VocabSrsRecord>;
  practiceAttempts: PracticeAttempt[];
  shadowingVideos: ShadowingVideo[];
  shadowingSeedVersion?: number;
  videoNotes?: Record<string, VideoTimestampNote[]>;
  notebook: NotebookEntry[];
  topicNotes: Record<string, string>;
  bookmarks: BookmarkItem[];
  dailyLogs: Record<string, DailyActivityLog>;
  streakCount: number;
  lastStudyDate: string | null;
  totalStudySeconds: number;
}
