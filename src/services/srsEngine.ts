import { SrsRating, VocabSrsRecord } from '../types';

const DAY_MS = 24 * 60 * 60 * 1000;

export function createInitialSrsRecord(vocabId: string, topicId: string): VocabSrsRecord {
  return {
    vocabId,
    topicId,
    status: 'new',
    isFavorite: false,
    needReview: false,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapseCount: 0,
    nextReviewAt: new Date().toISOString(),
  };
}

/**
 * SM-2 Spaced Repetition Algorithm
 * Ratings:
 *  - again: forgot -> reset repetitions, short retry, increment lapseCount
 *  - hard: remembered with effort -> gentle interval, slight ease drop
 *  - good: remembered well -> standard SM-2 progression (1d -> 6d -> interval * EF)
 *  - easy: effortless -> longer jump, slight ease boost
 */
export function calculateNextSrs(
  record: VocabSrsRecord,
  rating: SrsRating,
  now: Date = new Date()
): VocabSrsRecord {
  let { easeFactor, intervalDays, repetitions, lapseCount } = record;
  let status: VocabSrsRecord['status'] = record.status;
  let needReview = record.needReview;

  if (rating === 'again') {
    repetitions = 0;
    intervalDays = 0;
    lapseCount += 1;
    easeFactor = Math.max(1.3, +(easeFactor - 0.2).toFixed(2));
    status = 'learning';
    needReview = true;
    // Schedule 10 minutes later so it reappears in today's session
    const nextDate = new Date(now.getTime() + 10 * 60 * 1000);
    return {
      ...record,
      easeFactor,
      intervalDays,
      repetitions,
      lapseCount,
      status,
      needReview,
      nextReviewAt: nextDate.toISOString(),
      lastReviewedAt: now.toISOString(),
    };
  }

  if (rating === 'hard') {
    repetitions = Math.max(1, repetitions);
    intervalDays = intervalDays <= 1 ? 1 : Math.max(1, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.3, +(easeFactor - 0.15).toFixed(2));
    status = 'learning';
    needReview = true;
  } else if (rating === 'good') {
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
    status = 'mastered';
    needReview = false;
  } else if (rating === 'easy') {
    if (repetitions === 0) {
      intervalDays = 4;
    } else if (repetitions === 1) {
      intervalDays = 8;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor * 1.3);
    }
    repetitions += 1;
    easeFactor = +(easeFactor + 0.15).toFixed(2);
    status = 'mastered';
    needReview = false;
  }

  const nextDate = new Date(now.getTime() + intervalDays * DAY_MS);

  return {
    ...record,
    easeFactor,
    intervalDays,
    repetitions,
    lapseCount,
    status,
    needReview,
    nextReviewAt: nextDate.toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}

export function isDueForReview(record: VocabSrsRecord, now: Date = new Date()): boolean {
  if (record.needReview) return true;
  if (record.status === 'new') return false;
  return new Date(record.nextReviewAt).getTime() <= now.getTime();
}

export function isDifficultWord(record: VocabSrsRecord): boolean {
  return record.lapseCount >= 1 || record.easeFactor <= 2.1 || record.needReview;
}

export function getNextIntervalLabel(record: VocabSrsRecord, rating: SrsRating): string {
  if (rating === 'again') return '10 phút';
  const simulated = calculateNextSrs(record, rating);
  if (simulated.intervalDays <= 1) return '1 ngày';
  return `${simulated.intervalDays} ngày`;
}
