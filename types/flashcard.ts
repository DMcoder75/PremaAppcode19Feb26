export type CardState = 'new' | 'learning' | 'review' | 'relearning';

export type Card = {
  id: string;
  deckId: string;
  front: string;
  back: string;
  imageUrl?: string;
  state: CardState;
  easeFactor: number;
  interval: number;
  repetitions: number;
  dueDate: number;
  lapses: number;
  lastReviewed?: number;
  createdAt: number;
  suspended: boolean;
  flagged: boolean;
  tags: string[];
};

export type DynamicDeckRule = {
  type: 'tag' | 'state' | 'due' | 'lapse' | 'flagged';
  value: string;
};

export type Deck = {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  createdAt: number;
  isDynamic: boolean;
  dynamicRules?: DynamicDeckRule[];
};

export type ReviewGrade = 'again' | 'hard' | 'good' | 'easy';

export type StudySession = {
  startTime: number;
  endTime?: number;
  cardsReviewed: number;
  grades: Record<ReviewGrade, number>;
};

export type DeckStats = {
  deckId: string;
  totalCards: number;
  newCards: number;
  learningCards: number;
  reviewCards: number;
  matureCards: number;
  lapseRate: number;
  retentionRate: number;
};

export type AppSettings = {
  newCardsPerDay: number;
  reviewsPerDay: number;
  algorithm: 'sm2' | 'fsrs';
  showAnswerTimer: boolean;
  vibrationEnabled: boolean;
  darkMode: boolean;
  fontSize: number;
  rtlEnabled: boolean;
};
