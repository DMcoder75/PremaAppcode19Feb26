export type DbUser = {
  id: string;
  email: string;
  username: string;
  password_hash: string;
  created_at: number;
};

export type DbUserSettings = {
  user_id: string;
  settings: {
    newCardsPerDay: number;
    reviewsPerDay: number;
    algorithm: 'sm2' | 'fsrs';
    showAnswerTimer: boolean;
    vibrationEnabled: boolean;
    darkMode: boolean;
    fontSize: number;
    rtlEnabled: boolean;
  };
};

export type DbDeck = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  is_dynamic: boolean;
  dynamic_rules: { type: 'tag' | 'state' | 'due' | 'lapse' | 'flagged'; value: string }[] | null;
  created_at: number;
};

export type DbCard = {
  id: string;
  user_id: string;
  deck_id: string;
  front: string;
  back: string;
  image_url: string | null;
  state: string;
  ease_factor: number;
  interval: number;
  repetitions: number;
  due_date: number;
  lapses: number;
  last_reviewed: number | null;
  created_at: number;
  suspended: boolean;
  flagged: boolean;
  tags: string[];
};

export type DbStudySession = {
  id: string;
  user_id: string;
  start_time: number;
  end_time: number | null;
  cards_reviewed: number;
  grades: Record<'again' | 'hard' | 'good' | 'easy', number>;
};

export type DbTemplateDeck = {
  id: string;
  title: string;
  description: string | null;
  cover_url: string | null;
  category: string;
  author_name: string | null;
  card_count: number;
  created_at: number;
  updated_at: number;
};

export type DbTemplateCard = {
  id: string;
  template_id: string;
  front: string;
  back: string;
  image_url: string | null;
  tags: string[];
  order_index: number;
};

export type DbMarketplaceDeck = {
  id: string;
  template_id: string;
  price_cents: number;
  is_free: boolean;
  rating_avg: number;
  rating_count: number;
  downloads: number;
  featured_rank: number | null;
  created_at: number;
  updated_at: number;
};

export type DbMarketplaceRating = {
  id: string;
  template_id: string;
  user_id: string;
  rating: number;
  review: string | null;
  created_at: number;
};

export type DbMarketplacePurchase = {
  id: string;
  user_id: string;
  template_id: string;
  price_cents: number;
  created_at: number;
};
