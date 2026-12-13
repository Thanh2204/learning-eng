import { FillBlankItem, TranslationItem } from '../types';

export function normalizeEnglish(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’'`]/g, "'")
    .replace(/\bi'm\b/g, 'i am')
    .replace(/\bdon't\b/g, 'do not')
    .replace(/\bdoesn't\b/g, 'does not')
    .replace(/\bdidn't\b/g, 'did not')
    .replace(/\bcan't\b/g, 'cannot')
    .replace(/\bwon't\b/g, 'will not')
    .replace(/\bisn't\b/g, 'is not')
    .replace(/\baren't\b/g, 'are not')
    .replace(/\bwe're\b/g, 'we are')
    .replace(/\bthey're\b/g, 'they are')
    .replace(/\byou're\b/g, 'you are')
    .replace(/\bit's\b/g, 'it is')
    .replace(/\bi've\b/g, 'i have')
    .replace(/\bwe've\b/g, 'we have')
    .replace(/\bi'd\b/g, 'i would')
    .replace(/\bthere's\b/g, 'there is')
    .replace(/[^a-z0-9\s']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkFillBlankAnswer(item: FillBlankItem, userAnswers: string[]): boolean[] {
  return item.blanks.map((expected, index) => {
    const userVal = normalizeEnglish(userAnswers[index] || '');
    if (!userVal) return false;

    const validList = [expected, ...(item.acceptedAlternatives?.[index] || [])].map(normalizeEnglish);
    return validList.includes(userVal);
  });
}

export interface TranslationGradeResult {
  status: 'correct' | 'acceptable' | 'incorrect';
  score: number; // 0, 0.85, 1
  matchedKeywords: string[];
  missingKeywords: string[];
  feedbackVi: string;
}

export function gradeTranslation(item: TranslationItem, userAnswer: string): TranslationGradeResult {
  const normalizedUser = normalizeEnglish(userAnswer);
  if (!normalizedUser) {
    return {
      status: 'incorrect',
      score: 0,
      matchedKeywords: [],
      missingKeywords: item.requiredKeywords,
      feedbackVi: 'Bạn chưa nhập câu trả lời.',
    };
  }

  const exactCandidates = [item.referenceEn, ...item.acceptablePatterns].map(normalizeEnglish);
  if (exactCandidates.includes(normalizedUser)) {
    return {
      status: 'correct',
      score: 1,
      matchedKeywords: item.requiredKeywords,
      missingKeywords: [],
      feedbackVi: 'Chính xác! Cách diễn đạt của bạn rất tự nhiên và đúng cấu trúc.',
    };
  }

  // Check semantic keyword coverage + reasonable length
  const userTokens = new Set(normalizedUser.split(' '));
  const matched: string[] = [];
  const missing: string[] = [];

  for (const kw of item.requiredKeywords) {
    const kwNorm = normalizeEnglish(kw);
    if (normalizedUser.includes(kwNorm) || kwNorm.split(' ').every((t) => userTokens.has(t))) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  const coverage = item.requiredKeywords.length > 0 ? matched.length / item.requiredKeywords.length : 0;
  const wordCount = normalizedUser.split(' ').length;

  if (coverage >= 0.75 && wordCount >= 3) {
    return {
      status: 'acceptable',
      score: 0.9,
      matchedKeywords: matched,
      missingKeywords: missing,
      feedbackVi:
        'Cách diễn đạt tương đương hợp lý! Bạn đã truyền tải đủ ý chính. Hãy so sánh thêm với câu tham khảo để diễn đạt tự nhiên hơn.',
    };
  }

  if (coverage >= 0.5 && wordCount >= 3) {
    return {
      status: 'incorrect',
      score: 0,
      matchedKeywords: matched,
      missingKeywords: missing,
      feedbackVi: `Gần đúng rồi! Bạn còn thiếu một số từ khóa quan trọng: ${missing.join(', ')}.`,
    };
  }

  return {
    status: 'incorrect',
    score: 0,
    matchedKeywords: matched,
    missingKeywords: missing,
    feedbackVi: 'Câu dịch chưa sát nghĩa hoặc thiếu cấu trúc chính. Hãy xem đáp án tham khảo và ghi chú bên dưới.',
  };
}
