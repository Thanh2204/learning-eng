import { VocabularyItem } from '../../types';

export interface CamExtraEntry {
  g: string; // groupName (e.g., 'Nouns', 'Verbs', 'Adjectives', 'Phrases & Collocations')
  w: string; // English headword / phrase
  ipa: string; // IPA pronunciation
  p: VocabularyItem['partOfSpeech'];
  vi: string; // Vietnamese meaning
  en: string; // Concise English definition
  ex: string; // Natural IELTS English example
  exVi: string; // Vietnamese translation of example
  c: string[]; // Collocations
  syn?: string[]; // Optional synonyms
  ant?: string[]; // Optional antonyms
}

export function buildCamExtraVocab(unitNumber: number, entries: CamExtraEntry[]): VocabularyItem[] {
  const topicId = `t-cam-u${unitNumber}`;
  const sourceTag = `Cambridge Vocab for IELTS • Unit ${unitNumber}`;
  return entries.map((e, idx) => ({
    id: `v-cam-u${unitNumber}-ext-${idx + 1}`,
    topicId,
    groupName: e.g,
    word: e.w,
    ipa: e.ipa,
    partOfSpeech: e.p,
    meaningVi: e.vi,
    definitionEn: e.en,
    exampleEn: e.ex,
    exampleVi: e.exVi,
    collocations: e.c,
    synonyms: e.syn,
    antonyms: e.ant,
    sourceTag,
  }));
}
