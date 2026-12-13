import { Topic, VocabularyItem } from '../../types';

export interface CamWordSeed {
  group: string;
  word: string;
  ipa: string;
  pos: VocabularyItem['partOfSpeech'];
  vi: string;
  en: string;
  exEn: string;
  exVi: string;
  colls: string[];
  syn?: string[];
  ant?: string[];
}

export interface CamUnitSeed {
  unitNumber: number;
  slug: string;
  title: string;
  viTitle: string;
  description: string;
  objectives: string[];
  words: CamWordSeed[];
  grammar: {
    title: string;
    formula: string;
    usageVi: string;
    whenToUseVi: string;
    exampleEn: string;
    exampleVi: string;
    exampleExplainVi: string;
    wrong: string;
    right: string;
    mistakeReasonVi: string;
    quizQ: string;
    quizOpts: string[];
    quizAns: number;
    quizExplainVi: string;
  };
  examples: { tag: string; en: string; vi: string; note: string }[];
  fillBlanks: { sentence: string; blanks: string[]; alts?: string[][]; hintVi: string; explainVi: string }[];
  listening: {
    compTitle: string;
    compTranscript: string;
    compVi: string;
    compQ: string;
    compOpts: string[];
    compAns: number;
    compExplain: string;
    dictTitle: string;
    dictTranscript: string;
    dictVi: string;
    dictSentence: string;
    dictAnswer: string;
    dictExplain: string;
  };
  ordering: { chunks: string[]; sentence: string; vi: string; note: string }[];
  mcq: { cat: 'vocabulary' | 'grammar'; q: string; opts: string[]; ans: number; explain: string }[];
  translation: { vi: string; ref: string; alts: string[]; kws: string[]; tip: string }[];
  speaking: {
    partLabel: string;
    title: string;
    situationVi: string;
    objectiveVi: string;
    useful: { en: string; vi: string }[];
    examinerQ: string;
    examinerQVi: string;
    candidateA: string;
    candidateAVi: string;
    taskVi: string;
    guidingQs: string[];
    sampleAnswer: string;
    examinerName: string;
    rpSteps: {
      promptEn: string;
      hintVi: string;
      suggested: string[];
      kws: string[];
      ideal: string;
    }[];
  };
}

export function buildCambridgeUnit(seed: CamUnitSeed): Topic {
  const u = seed.unitNumber;
  const id = `t-cam-u${u}`;
  const sourceTag = `Cambridge Vocab for IELTS • Unit ${u}`;

  return {
    id,
    levelId: 'level-5',
    slug: `cambridge-unit-${u}-${seed.slug}`,
    title: `Unit ${u}: ${seed.title}`,
    viTitle: seed.viTitle,
    description: seed.description,
    estimatedMinutes: 45,
    objectives: seed.objectives,
    tags: ['IELTS', 'Cambridge Book', `Unit ${u}`],
    orderIndex: u,
    vocabulary: seed.words.map((w, idx) => ({
      id: `v-cam-u${u}-${idx + 1}`,
      topicId: id,
      groupName: w.group,
      word: w.word,
      ipa: w.ipa,
      partOfSpeech: w.pos,
      meaningVi: w.vi,
      definitionEn: w.en,
      exampleEn: w.exEn,
      exampleVi: w.exVi,
      collocations: w.colls,
      synonyms: w.syn,
      antonyms: w.ant,
      sourceTag,
    })),
    grammar: [
      {
        id: `g-cam-u${u}-1`,
        topicId: id,
        title: seed.grammar.title,
        formula: seed.grammar.formula,
        usageVi: seed.grammar.usageVi,
        whenToUseVi: seed.grammar.whenToUseVi,
        examples: [
          {
            en: seed.grammar.exampleEn,
            vi: seed.grammar.exampleVi,
            explanationVi: seed.grammar.exampleExplainVi,
          },
        ],
        commonMistakes: [
          {
            wrong: seed.grammar.wrong,
            right: seed.grammar.right,
            reasonVi: seed.grammar.mistakeReasonVi,
          },
        ],
        miniExercises: [
          {
            id: `gm-cam-u${u}-1`,
            question: seed.grammar.quizQ,
            options: seed.grammar.quizOpts,
            correctIndex: seed.grammar.quizAns,
            explanationVi: seed.grammar.quizExplainVi,
          },
        ],
      },
    ],
    examples: seed.examples.map((ex, idx) => ({
      id: `ex-cam-u${u}-${idx + 1}`,
      topicId: id,
      contextTag: ex.tag,
      sentenceEn: ex.en,
      translationVi: ex.vi,
      usageNoteVi: ex.note,
    })),
    practice: {
      fillBlanks: seed.fillBlanks.map((fb, idx) => ({
        id: `fb-cam-u${u}-${idx + 1}`,
        sentence: fb.sentence,
        blanks: fb.blanks,
        acceptedAlternatives: fb.alts,
        hintVi: fb.hintVi,
        explanationVi: fb.explainVi,
      })),
      listening: [
        {
          id: `ls-cam-u${u}-1`,
          title: seed.listening.compTitle,
          transcript: seed.listening.compTranscript,
          translationVi: seed.listening.compVi,
          type: 'comprehension',
          question: seed.listening.compQ,
          options: seed.listening.compOpts,
          correctIndex: seed.listening.compAns,
          explanationVi: seed.listening.compExplain,
        },
        {
          id: `ls-cam-u${u}-2`,
          title: seed.listening.dictTitle,
          transcript: seed.listening.dictTranscript,
          translationVi: seed.listening.dictVi,
          type: 'dictation',
          sentenceWithBlank: seed.listening.dictSentence,
          blankAnswer: seed.listening.dictAnswer,
          explanationVi: seed.listening.dictExplain,
        },
      ],
      sentenceOrdering: seed.ordering.map((o, idx) => ({
        id: `so-cam-u${u}-${idx + 1}`,
        chunks: o.chunks,
        correctSentence: o.sentence,
        translationVi: o.vi,
        structureNoteVi: o.note,
      })),
      multipleChoice: seed.mcq.map((m, idx) => ({
        id: `mc-cam-u${u}-${idx + 1}`,
        category: m.cat,
        question: m.q,
        options: m.opts,
        correctIndex: m.ans,
        explanationVi: m.explain,
      })),
      translation: seed.translation.map((tr, idx) => ({
        id: `tr-cam-u${u}-${idx + 1}`,
        vietnamese: tr.vi,
        referenceEn: tr.ref,
        acceptablePatterns: tr.alts,
        requiredKeywords: tr.kws,
        tipVi: tr.tip,
      })),
    },
    conversations: [
      {
        id: `cv-cam-u${u}-1`,
        topicId: id,
        title: `${seed.speaking.partLabel}: ${seed.speaking.title}`,
        situationVi: seed.speaking.situationVi,
        objectiveVi: seed.speaking.objectiveVi,
        usefulExpressions: seed.speaking.useful,
        dialogue: [
          {
            speaker: 'Examiner',
            role: 'IELTS Examiner',
            textEn: seed.speaking.examinerQ,
            textVi: seed.speaking.examinerQVi,
          },
          {
            speaker: 'You',
            role: 'IELTS Candidate',
            textEn: seed.speaking.candidateA,
            textVi: seed.speaking.candidateAVi,
          },
        ],
        keyVocab: seed.words.slice(0, 5).map((w) => w.word),
        speakingPrompt: {
          taskVi: seed.speaking.taskVi,
          guidingQuestionsEn: seed.speaking.guidingQs,
          sampleAnswerEn: seed.speaking.sampleAnswer,
        },
        roleplay: {
          userRole: 'IELTS Candidate',
          partnerRole: 'IELTS Speaking Examiner',
          partnerName: seed.speaking.examinerName,
          scenarioContextEn: `Cambridge Vocabulary for IELTS Unit ${u} (${seed.title}) IELTS Speaking assessment.`,
          steps: seed.speaking.rpSteps.map((s) => ({
            partnerPromptEn: s.promptEn,
            partnerPromptViHint: s.hintVi,
            suggestedExpressions: s.suggested,
            expectedKeywords: s.kws,
            idealSampleEn: s.ideal,
          })),
        },
      },
    ],
  };
}
