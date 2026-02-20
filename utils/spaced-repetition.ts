import { Card, ReviewGrade } from '../types/flashcard';

const MINUTES_PER_DAY = 1440;

export function calculateNextReview(
  card: Card,
  grade: ReviewGrade,
  algorithm: 'sm2' | 'fsrs' = 'sm2'
): Partial<Card> {
  if (algorithm === 'fsrs') {
    return calculateFSRS(card, grade);
  }
  return calculateSM2(card, grade);
}

function calculateSM2(card: Card, grade: ReviewGrade): Partial<Card> {
  const now = Date.now();
  let { easeFactor, interval, repetitions, state, lapses } = card;

  if (grade === 'again') {
    repetitions = 0;
    interval = 1;
    lapses += 1;
    state = card.state === 'new' ? 'learning' : 'relearning';
  } else {
    repetitions += 1;

    if (repetitions === 1) {
      interval = 1;
      state = 'learning';
    } else if (repetitions === 2) {
      interval = 6;
      state = 'learning';
    } else {
      state = 'review';
      if (grade === 'hard') {
        easeFactor = Math.max(1.3, easeFactor - 0.15);
        interval = Math.round(interval * 1.2);
      } else if (grade === 'good') {
        interval = Math.round(interval * easeFactor);
      } else if (grade === 'easy') {
        easeFactor = easeFactor + 0.15;
        interval = Math.round(interval * easeFactor * 1.3);
      }
    }
  }

  const dueDate = now + interval * MINUTES_PER_DAY * 60 * 1000;

  return {
    easeFactor,
    interval,
    repetitions,
    state,
    dueDate,
    lapses,
    lastReviewed: now,
  };
}

function calculateFSRS(card: Card, grade: ReviewGrade): Partial<Card> {
  const now = Date.now();
  let { easeFactor, interval, repetitions, state, lapses } = card;

  const gradeMap: Record<ReviewGrade, number> = {
    again: 1,
    hard: 2,
    good: 3,
    easy: 4,
  };
  const rating = gradeMap[grade];

  const w = [0.4, 0.6, 2.4, 5.8, 4.93, 0.94, 0.86, 0.01, 1.49, 0.14, 0.94, 2.18, 0.05, 0.34, 1.26, 0.29, 2.61];

  if (card.state === 'new' || repetitions === 0) {
    const initialStability = [
      w[0],
      w[1],
      w[2],
      w[3],
    ];
    interval = Math.max(1, Math.round(initialStability[rating - 1]));
    easeFactor = rating >= 3 ? Math.max(1.3, easeFactor) : Math.max(1.3, easeFactor - 0.2);
    repetitions = 1;
    state = rating === 1 ? 'learning' : (rating === 2 ? 'learning' : 'review');

    if (grade === 'again') {
      lapses += 1;
      state = 'learning';
      interval = 1;
    }
  } else {
    const elapsedDays = card.lastReviewed
      ? Math.max(1, Math.round((now - card.lastReviewed) / (MINUTES_PER_DAY * 60 * 1000)))
      : interval;

    const retrievability = Math.pow(1 + elapsedDays / (9 * interval), -1);

    if (grade === 'again') {
      lapses += 1;
      state = 'relearning';
      easeFactor = Math.max(1.3, easeFactor - 0.2);
      interval = Math.max(1, Math.round(interval * 0.5 * w[5]));
      repetitions = 0;
    } else if (grade === 'hard') {
      state = 'review';
      easeFactor = Math.max(1.3, easeFactor - 0.15);
      const newStability = interval * (1 + Math.exp(w[8]) * (11 - rating) * Math.pow(interval, -w[9]) * (Math.exp((1 - retrievability) * w[10]) - 1));
      interval = Math.max(interval + 1, Math.round(newStability * 0.8));
      repetitions += 1;
    } else if (grade === 'good') {
      state = 'review';
      const newStability = interval * (1 + Math.exp(w[8]) * (11 - rating) * Math.pow(interval, -w[9]) * (Math.exp((1 - retrievability) * w[10]) - 1));
      interval = Math.max(interval + 1, Math.round(newStability));
      repetitions += 1;
    } else if (grade === 'easy') {
      state = 'review';
      easeFactor = easeFactor + 0.15;
      const newStability = interval * (1 + Math.exp(w[8]) * (11 - rating) * Math.pow(interval, -w[9]) * (Math.exp((1 - retrievability) * w[10]) - 1));
      interval = Math.max(interval + 1, Math.round(newStability * 1.3));
      repetitions += 1;
    }
  }

  interval = Math.min(interval, 36500);

  const dueDate = now + interval * MINUTES_PER_DAY * 60 * 1000;

  return {
    easeFactor,
    interval,
    repetitions,
    state,
    dueDate,
    lapses,
    lastReviewed: now,
  };
}

export function isDueForReview(card: Card): boolean {
  return card.dueDate <= Date.now() && !card.suspended;
}

export function getCardsToReview(
  cards: Card[],
  newLimit: number,
  reviewLimit: number
): Card[] {
  const newCards = cards
    .filter(c => c.state === 'new' && !c.suspended)
    .slice(0, newLimit);

  const dueCards = cards
    .filter(c => c.state !== 'new' && isDueForReview(c))
    .sort((a, b) => a.dueDate - b.dueDate)
    .slice(0, reviewLimit);

  return [...dueCards, ...newCards];
}

export function calculateRetention(cards: Card[]): number {
  const reviewedCards = cards.filter(c => c.lastReviewed);
  if (reviewedCards.length === 0) return 0;

  const matureCards = reviewedCards.filter(c => c.interval >= 21);
  return matureCards.length / reviewedCards.length;
}

export function getForecast(cards: Card[], days: number = 7): number[] {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const forecast: number[] = [];

  for (let i = 0; i < days; i++) {
    const dayStart = now + i * dayMs;
    const dayEnd = dayStart + dayMs;
    const dueCount = cards.filter(c =>
      !c.suspended && c.dueDate >= dayStart && c.dueDate < dayEnd
    ).length;
    forecast.push(dueCount);
  }

  return forecast;
}
