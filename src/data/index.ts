import { ConversationScenario, GrammarPoint, Level, Topic, VocabularyItem } from '../types';
import { LEVELS } from './levels';
import { LEVEL_1_TOPICS } from './topics/level1';
import { LEVEL_1_EXTRA_TOPICS } from './topics/level1Extra';
import { LEVEL_2_TOPICS } from './topics/level2';
import { LEVEL_2_EXTRA_TOPICS } from './topics/level2Extra';
import { LEVEL_3_TOPICS } from './topics/level3';
import { LEVEL_3_EXTRA_TOPICS } from './topics/level3Extra';
import { LEVEL_4_IELTS_A_TOPICS } from './topics/level4IeltsA';
import { LEVEL_4_IELTS_B_TOPICS } from './topics/level4IeltsB';
import { CAMBRIDGE_UNITS_1_TO_5 } from './topics/cambridgeIeltsPart1';
import { CAMBRIDGE_UNITS_6_TO_10 } from './topics/cambridgeIeltsPart2';
import { CAMBRIDGE_UNITS_11_TO_15 } from './topics/cambridgeIeltsPart3';
import { CAMBRIDGE_UNITS_16_TO_20 } from './topics/cambridgeIeltsPart4';
import { CAMBRIDGE_UNITS_21_TO_25 } from './topics/cambridgeIeltsPart5';
import { LEVEL_1_VOCAB_EXTRA } from './vocabPacks/level1VocabPack';
import { LEVEL_2_VOCAB_EXTRA } from './vocabPacks/level2VocabPack';
import { LEVEL_3_VOCAB_EXTRA } from './vocabPacks/level3VocabPack';
import { LEVEL_4_IELTS_VOCAB_EXTRA } from './vocabPacks/level4IeltsVocabPack';
import { CAMBRIDGE_FULL_U1_5 } from './vocabPacks/cambridgeFullU1_5';
import { CAMBRIDGE_FULL_U6_10 } from './vocabPacks/cambridgeFullU6_10';
import { CAMBRIDGE_FULL_U11_15 } from './vocabPacks/cambridgeFullU11_15';
import { CAMBRIDGE_FULL_U16_20 } from './vocabPacks/cambridgeFullU16_20';

export { LEVELS };

const EXTRA_VOCAB_BY_TOPIC: Record<string, VocabularyItem[]> = {};
for (const item of [
  ...LEVEL_1_VOCAB_EXTRA,
  ...LEVEL_2_VOCAB_EXTRA,
  ...LEVEL_3_VOCAB_EXTRA,
  ...LEVEL_4_IELTS_VOCAB_EXTRA,
  ...CAMBRIDGE_FULL_U1_5,
  ...CAMBRIDGE_FULL_U6_10,
  ...CAMBRIDGE_FULL_U11_15,
  ...CAMBRIDGE_FULL_U16_20,
]) {
  if (!EXTRA_VOCAB_BY_TOPIC[item.topicId]) {
    EXTRA_VOCAB_BY_TOPIC[item.topicId] = [];
  }
  EXTRA_VOCAB_BY_TOPIC[item.topicId].push(item);
}

const RAW_TOPICS: Topic[] = [
  ...LEVEL_1_TOPICS,
  ...LEVEL_1_EXTRA_TOPICS,
  ...LEVEL_2_TOPICS,
  ...LEVEL_2_EXTRA_TOPICS,
  ...LEVEL_3_TOPICS,
  ...LEVEL_3_EXTRA_TOPICS,
  ...LEVEL_4_IELTS_A_TOPICS,
  ...LEVEL_4_IELTS_B_TOPICS,
  ...CAMBRIDGE_UNITS_1_TO_5,
  ...CAMBRIDGE_UNITS_6_TO_10,
  ...CAMBRIDGE_UNITS_11_TO_15,
  ...CAMBRIDGE_UNITS_16_TO_20,
  ...CAMBRIDGE_UNITS_21_TO_25,
];

export const ALL_TOPICS: Topic[] = RAW_TOPICS.map((topic) => {
  const extras = EXTRA_VOCAB_BY_TOPIC[topic.id] || [];
  if (extras.length === 0) return topic;
  const existingIds = new Set(topic.vocabulary.map((v) => v.id));
  const mergedVocab = [
    ...topic.vocabulary,
    ...extras.filter((v) => !existingIds.has(v.id)),
  ];
  return {
    ...topic,
    vocabulary: mergedVocab,
  };
});

// Module-level slices
export const GENERAL_IT_LEVELS: Level[] = LEVELS.filter((l) => l.track === 'general_it');
export const IELTS_LEVELS: Level[] = LEVELS.filter(
  (l) => l.track === 'ielts_topics' || l.track === 'ielts_book'
);

export const GENERAL_IT_TOPICS: Topic[] = ALL_TOPICS.filter((t) =>
  GENERAL_IT_LEVELS.some((l) => l.id === t.levelId)
);
export const IELTS_THEMATIC_TOPICS: Topic[] = ALL_TOPICS.filter((t) => t.levelId === 'level-4');
export const CAMBRIDGE_BOOK_TOPICS: Topic[] = ALL_TOPICS.filter((t) => t.levelId === 'level-5').sort(
  (a, b) => a.orderIndex - b.orderIndex
);
export const ALL_IELTS_TOPICS: Topic[] = [...IELTS_THEMATIC_TOPICS, ...CAMBRIDGE_BOOK_TOPICS];

export const ALL_VOCAB: VocabularyItem[] = ALL_TOPICS.flatMap((t) => t.vocabulary);

export const ALL_GRAMMAR: (GrammarPoint & { topicTitle: string; topicSlug: string })[] = ALL_TOPICS.flatMap(
  (t) => t.grammar.map((g) => ({ ...g, topicTitle: t.title, topicSlug: t.slug }))
);

export const ALL_CONVERSATIONS: (ConversationScenario & { topicTitle: string; topicSlug: string })[] =
  ALL_TOPICS.flatMap((t) =>
    t.conversations.map((c) => ({ ...c, topicTitle: t.title, topicSlug: t.slug }))
  );

export function getLevelById(levelId: string): Level | undefined {
  return LEVELS.find((l) => l.id === levelId);
}

export function getTopicById(topicId: string): Topic | undefined {
  return ALL_TOPICS.find((t) => t.id === topicId);
}

export function getTopicBySlug(slug: string): Topic | undefined {
  return ALL_TOPICS.find((t) => t.slug === slug);
}

export function getTopicsByLevel(levelId: string): Topic[] {
  return ALL_TOPICS.filter((t) => t.levelId === levelId).sort((a, b) => a.orderIndex - b.orderIndex);
}
