import createContextHook from '@nkzw/create-context-hook';
import { useCallback, useEffect, useState, useMemo } from 'react';
import { Card, Deck, AppSettings, ReviewGrade, StudySession, DynamicDeckRule } from '../types/flashcard';
import { SampleDeck } from '../mocks/sample-decks';
import { calculateNextReview, getCardsToReview } from '../utils/spaced-repetition';
import { supabase } from '../lib/supabase';
import { useAuth } from './auth-context';

const DEFAULT_SETTINGS: AppSettings = {
  newCardsPerDay: 20,
  reviewsPerDay: 100,
  algorithm: 'sm2',
  showAnswerTimer: true,
  vibrationEnabled: true,
  darkMode: false,
  fontSize: 16,
  rtlEnabled: false,
};

type DbCard = {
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

type DbDeck = {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  is_dynamic: boolean;
  dynamic_rules: DynamicDeckRule[] | null;
  created_at: number;
};

function dbCardToCard(db: DbCard): Card {
  return {
    id: db.id,
    deckId: db.deck_id,
    front: db.front,
    back: db.back,
    imageUrl: db.image_url ?? undefined,
    state: db.state as Card['state'],
    easeFactor: db.ease_factor,
    interval: db.interval,
    repetitions: db.repetitions,
    dueDate: db.due_date,
    lapses: db.lapses,
    lastReviewed: db.last_reviewed ?? undefined,
    createdAt: db.created_at,
    suspended: db.suspended,
    flagged: db.flagged,
    tags: db.tags ?? [],
  };
}

function cardToDb(card: Card, userId: string): DbCard {
  return {
    id: card.id,
    user_id: userId,
    deck_id: card.deckId,
    front: card.front,
    back: card.back,
    image_url: card.imageUrl ?? null,
    state: card.state,
    ease_factor: card.easeFactor,
    interval: card.interval,
    repetitions: card.repetitions,
    due_date: card.dueDate,
    lapses: card.lapses,
    last_reviewed: card.lastReviewed ?? null,
    created_at: card.createdAt,
    suspended: card.suspended,
    flagged: card.flagged,
    tags: card.tags,
  };
}

function dbDeckToDeck(db: DbDeck): Deck {
  return {
    id: db.id,
    name: db.name,
    description: db.description ?? undefined,
    parentId: db.parent_id ?? undefined,
    createdAt: db.created_at,
    isDynamic: db.is_dynamic,
    dynamicRules: db.dynamic_rules ?? undefined,
  };
}

function deckToDb(deck: Deck, userId: string): DbDeck {
  return {
    id: deck.id,
    user_id: userId,
    name: deck.name,
    description: deck.description ?? null,
    parent_id: deck.parentId ?? null,
    is_dynamic: deck.isDynamic,
    dynamic_rules: deck.dynamicRules ?? null,
    created_at: deck.createdAt,
  };
}

export const [FlashcardProvider, useFlashcards] = createContextHook(() => {
  const { user } = useAuth();
  const userId = user?.id ?? '';

  const [cards, setCards] = useState<Card[]>([]);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (userId) {
      loadData();
    }
  }, [userId]);

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      console.log('flashcard-loading-data', userId);
      const [cardsRes, decksRes, settingsRes, sessionsRes] = await Promise.all([
        supabase.from('cards').select('*').eq('user_id', userId),
        supabase.from('decks').select('*').eq('user_id', userId),
        supabase.from('user_settings').select('settings').eq('user_id', userId).single(),
        supabase.from('study_sessions').select('*').eq('user_id', userId).order('start_time', { ascending: false }),
      ]);

      if (cardsRes.data) {
        setCards(cardsRes.data.map(dbCardToCard));
        console.log('flashcard-loaded-cards', cardsRes.data.length);
      }
      if (cardsRes.error) console.error('flashcard-load-cards-error', cardsRes.error);

      if (decksRes.data) {
        setDecks(decksRes.data.map(dbDeckToDeck));
        console.log('flashcard-loaded-decks', decksRes.data.length);
      }
      if (decksRes.error) console.error('flashcard-load-decks-error', decksRes.error);

      if (settingsRes.data?.settings) {
        setSettings({ ...DEFAULT_SETTINGS, ...settingsRes.data.settings });
      }

      if (sessionsRes.data) {
        setSessions(sessionsRes.data.map((s: any) => ({
          startTime: s.start_time,
          endTime: s.end_time ?? undefined,
          cardsReviewed: s.cards_reviewed,
          grades: s.grades,
        })));
      }
    } catch (error) {
      console.error('flashcard-load-data-error', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const createDeck = useCallback(async (name: string, description?: string, parentId?: string) => {
    const newDeck: Deck = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      description,
      parentId,
      createdAt: Date.now(),
      isDynamic: false,
    };

    setDecks(prev => [...prev, newDeck]);

    const { error } = await supabase.from('decks').insert(deckToDb(newDeck, userId));
    if (error) {
      console.error('flashcard-create-deck-error', error);
      setDecks(prev => prev.filter(d => d.id !== newDeck.id));
    }
    return newDeck;
  }, [userId]);

  const createDynamicDeck = useCallback(async (name: string, rules: DynamicDeckRule[], description?: string) => {
    const newDeck: Deck = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name,
      description,
      createdAt: Date.now(),
      isDynamic: true,
      dynamicRules: rules,
    };

    setDecks(prev => [...prev, newDeck]);

    const { error } = await supabase.from('decks').insert(deckToDb(newDeck, userId));
    if (error) {
      console.error('flashcard-create-dynamic-deck-error', error);
      setDecks(prev => prev.filter(d => d.id !== newDeck.id));
    }
    return newDeck;
  }, [userId]);

  const renameDeck = useCallback(async (deckId: string, newName: string) => {
    setDecks(prev => prev.map(d => d.id === deckId ? { ...d, name: newName } : d));
    const { error } = await supabase.from('decks').update({ name: newName }).eq('id', deckId).eq('user_id', userId);
    if (error) console.error('flashcard-rename-deck-error', error);
  }, [userId]);

  const updateDeck = useCallback(async (deckId: string, updates: Partial<Deck>) => {
    setDecks(prev => prev.map(d => d.id === deckId ? { ...d, ...updates } : d));
    const dbUpdates: Record<string, any> = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.parentId !== undefined) dbUpdates.parent_id = updates.parentId;
    if (updates.isDynamic !== undefined) dbUpdates.is_dynamic = updates.isDynamic;
    if (updates.dynamicRules !== undefined) dbUpdates.dynamic_rules = updates.dynamicRules;

    const { error } = await supabase.from('decks').update(dbUpdates).eq('id', deckId).eq('user_id', userId);
    if (error) console.error('flashcard-update-deck-error', error);
  }, [userId]);

  const deleteDeck = useCallback(async (deckId: string) => {
    const deck = decks.find(d => d.id === deckId);
    const childDecks = decks.filter(d => d.parentId === deckId).map(d => d.id);
    const allDeckIds = [deckId, ...childDecks];

    setDecks(prev => prev.filter(d => !allDeckIds.includes(d.id)));
    if (!deck?.isDynamic) {
      setCards(prev => prev.filter(c => !allDeckIds.includes(c.deckId)));
    }

    const { error: cardsError } = await supabase.from('cards').delete().in('deck_id', allDeckIds).eq('user_id', userId);
    if (cardsError) console.error('flashcard-delete-deck-cards-error', cardsError);

    const { error: decksError } = await supabase.from('decks').delete().in('id', allDeckIds).eq('user_id', userId);
    if (decksError) console.error('flashcard-delete-deck-error', decksError);
  }, [decks, userId]);

  const createCard = useCallback(async (
    deckId: string,
    front: string,
    back: string,
    tags: string[] = [],
    imageUrl?: string
  ) => {
    const newCard: Card = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      deckId,
      front,
      back,
      imageUrl,
      state: 'new',
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
      dueDate: Date.now(),
      lapses: 0,
      createdAt: Date.now(),
      suspended: false,
      flagged: false,
      tags,
    };

    setCards(prev => [...prev, newCard]);

    const { error } = await supabase.from('cards').insert(cardToDb(newCard, userId));
    if (error) {
      console.error('flashcard-create-card-error', error);
      setCards(prev => prev.filter(c => c.id !== newCard.id));
    }
    return newCard;
  }, [userId]);

  const updateCard = useCallback(async (cardId: string, updates: Partial<Card>) => {
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, ...updates } : c));

    const dbUpdates: Record<string, any> = {};
    if (updates.front !== undefined) dbUpdates.front = updates.front;
    if (updates.back !== undefined) dbUpdates.back = updates.back;
    if (updates.imageUrl !== undefined) dbUpdates.image_url = updates.imageUrl;
    if (updates.state !== undefined) dbUpdates.state = updates.state;
    if (updates.easeFactor !== undefined) dbUpdates.ease_factor = updates.easeFactor;
    if (updates.interval !== undefined) dbUpdates.interval = updates.interval;
    if (updates.repetitions !== undefined) dbUpdates.repetitions = updates.repetitions;
    if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;
    if (updates.lapses !== undefined) dbUpdates.lapses = updates.lapses;
    if (updates.lastReviewed !== undefined) dbUpdates.last_reviewed = updates.lastReviewed;
    if (updates.suspended !== undefined) dbUpdates.suspended = updates.suspended;
    if (updates.flagged !== undefined) dbUpdates.flagged = updates.flagged;
    if (updates.tags !== undefined) dbUpdates.tags = updates.tags;
    if (updates.deckId !== undefined) dbUpdates.deck_id = updates.deckId;

    const { error } = await supabase.from('cards').update(dbUpdates).eq('id', cardId).eq('user_id', userId);
    if (error) console.error('flashcard-update-card-error', error);
  }, [userId]);

  const deleteCard = useCallback(async (cardId: string) => {
    setCards(prev => prev.filter(c => c.id !== cardId));
    const { error } = await supabase.from('cards').delete().eq('id', cardId).eq('user_id', userId);
    if (error) console.error('flashcard-delete-card-error', error);
  }, [userId]);

  const deleteCards = useCallback(async (cardIds: string[]) => {
    setCards(prev => prev.filter(c => !cardIds.includes(c.id)));
    const { error } = await supabase.from('cards').delete().in('id', cardIds).eq('user_id', userId);
    if (error) console.error('flashcard-delete-cards-error', error);
  }, [userId]);

  const toggleSuspendCard = useCallback(async (cardId: string) => {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    await updateCard(cardId, { suspended: !card.suspended });
  }, [cards, updateCard]);

  const toggleFlagCard = useCallback(async (cardId: string) => {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    await updateCard(cardId, { flagged: !card.flagged });
  }, [cards, updateCard]);

  const suspendCards = useCallback(async (cardIds: string[]) => {
    setCards(prev => prev.map(c => cardIds.includes(c.id) ? { ...c, suspended: true } : c));
    const { error } = await supabase.from('cards').update({ suspended: true }).in('id', cardIds).eq('user_id', userId);
    if (error) console.error('flashcard-suspend-cards-error', error);
  }, [userId]);

  const unsuspendCards = useCallback(async (cardIds: string[]) => {
    setCards(prev => prev.map(c => cardIds.includes(c.id) ? { ...c, suspended: false } : c));
    const { error } = await supabase.from('cards').update({ suspended: false }).in('id', cardIds).eq('user_id', userId);
    if (error) console.error('flashcard-unsuspend-cards-error', error);
  }, [userId]);

  const reviewCard = useCallback(async (cardId: string, grade: ReviewGrade) => {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    const updates = calculateNextReview(card, grade, settings.algorithm);
    await updateCard(cardId, updates);
  }, [cards, settings.algorithm, updateCard]);

  const getDynamicDeckCards = useCallback((deck: Deck): Card[] => {
    if (!deck.isDynamic || !deck.dynamicRules?.length) return [];
    return cards.filter(card => {
      return deck.dynamicRules!.every(rule => {
        switch (rule.type) {
          case 'tag':
            return card.tags.some(t => t.toLowerCase().includes(rule.value.toLowerCase()));
          case 'state':
            return card.state === rule.value;
          case 'due':
            if (rule.value === 'today') return card.dueDate <= Date.now() && !card.suspended;
            if (rule.value === 'overdue') return card.dueDate < Date.now() && !card.suspended;
            return true;
          case 'lapse':
            return card.lapses >= parseInt(rule.value, 10);
          case 'flagged':
            return card.flagged === (rule.value === 'true');
          default:
            return true;
        }
      });
    });
  }, [cards]);

  const getCardsByDeck = useCallback((deckId: string) => {
    const deck = decks.find(d => d.id === deckId);
    if (deck?.isDynamic) {
      return getDynamicDeckCards(deck);
    }
    return cards.filter(c => c.deckId === deckId);
  }, [cards, decks, getDynamicDeckCards]);

  const getSubDecks = useCallback((parentId: string) => {
    return decks.filter(d => d.parentId === parentId);
  }, [decks]);

  const getDueCards = useCallback((deckId?: string) => {
    let deckCards: Card[];
    if (deckId) {
      const deck = decks.find(d => d.id === deckId);
      if (deck?.isDynamic) {
        deckCards = getDynamicDeckCards(deck);
      } else {
        const childDeckIds = decks.filter(d => d.parentId === deckId).map(d => d.id);
        const allDeckIds = [deckId, ...childDeckIds];
        deckCards = cards.filter(c => allDeckIds.includes(c.deckId));
      }
    } else {
      deckCards = cards;
    }
    return getCardsToReview(deckCards, settings.newCardsPerDay, settings.reviewsPerDay);
  }, [cards, decks, settings.newCardsPerDay, settings.reviewsPerDay, getDynamicDeckCards]);

  const saveSettings = useCallback(async (newSettings: AppSettings) => {
    setSettings(newSettings);
    const { error } = await supabase
      .from('user_settings')
      .upsert({ user_id: userId, settings: newSettings });
    if (error) console.error('flashcard-save-settings-error', error);
  }, [userId]);

  const startSession = useCallback(async () => {
    const session: StudySession = {
      startTime: Date.now(),
      cardsReviewed: 0,
      grades: { again: 0, hard: 0, good: 0, easy: 0 },
    };
    setSessions(prev => [...prev, session]);

    const { error } = await supabase.from('study_sessions').insert({
      user_id: userId,
      start_time: session.startTime,
      cards_reviewed: 0,
      grades: session.grades,
    });
    if (error) console.error('flashcard-start-session-error', error);

    return session;
  }, [userId]);

  const endSession = useCallback(async (cardsReviewed: number, grades: Record<ReviewGrade, number>) => {
    const lastSession = sessions[sessions.length - 1];
    if (!lastSession) return;

    const endTime = Date.now();
    setSessions(prev => prev.map((s, i) =>
      i === prev.length - 1
        ? { ...s, endTime, cardsReviewed, grades }
        : s
    ));

    const { error } = await supabase
      .from('study_sessions')
      .update({ end_time: endTime, cards_reviewed: cardsReviewed, grades })
      .eq('user_id', userId)
      .eq('start_time', lastSession.startTime);
    if (error) console.error('flashcard-end-session-error', error);
  }, [sessions, userId]);

  const exportData = useCallback(async (): Promise<string> => {
    const data = {
      version: 1,
      exportedAt: Date.now(),
      cards,
      decks,
      sessions,
      settings,
    };
    return JSON.stringify(data, null, 2);
  }, [cards, decks, sessions, settings]);

  const installSampleDeck = useCallback(async (sampleDeck: SampleDeck): Promise<boolean> => {
    try {
      const existingDeck = decks.find(d => d.name === sampleDeck.name);
      if (existingDeck) {
        console.log('install-deck-already-exists', sampleDeck.name);
        return false;
      }

      const deckId = `installed-${sampleDeck.id}-${Date.now()}`;
      const newDeck: Deck = {
        id: deckId,
        name: sampleDeck.name,
        description: sampleDeck.description,
        createdAt: Date.now(),
        isDynamic: false,
      };

      const newCards: Card[] = sampleDeck.cards.map((card, index) => ({
        id: `${deckId}-card-${index}-${Date.now()}`,
        deckId,
        front: card.front,
        back: card.back,
        state: 'new' as const,
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        dueDate: Date.now(),
        lapses: 0,
        createdAt: Date.now() + index,
        suspended: false,
        flagged: false,
        tags: card.tags,
      }));

      setDecks(prev => [...prev, newDeck]);
      setCards(prev => [...prev, ...newCards]);

      const { error: deckError } = await supabase.from('decks').insert(deckToDb(newDeck, userId));
      if (deckError) {
        console.error('install-deck-insert-error', deckError);
        setDecks(prev => prev.filter(d => d.id !== deckId));
        return false;
      }

      const dbCards = newCards.map(c => cardToDb(c, userId));
      const batchSize = 100;
      for (let i = 0; i < dbCards.length; i += batchSize) {
        const batch = dbCards.slice(i, i + batchSize);
        const { error: cardsError } = await supabase.from('cards').insert(batch);
        if (cardsError) {
          console.error('install-deck-cards-error', cardsError);
        }
      }

      console.log('install-deck-success', sampleDeck.name, newCards.length);
      return true;
    } catch (error) {
      console.error('install-deck-error', error);
      return false;
    }
  }, [decks, userId]);

  const importData = useCallback(async (jsonString: string): Promise<boolean> => {
    try {
      const data = JSON.parse(jsonString);
      if (!data.version || !data.cards || !data.decks) {
        console.error('import-invalid-format');
        return false;
      }

      setSyncing(true);

      await supabase.from('cards').delete().eq('user_id', userId);
      await supabase.from('decks').delete().eq('user_id', userId);
      await supabase.from('study_sessions').delete().eq('user_id', userId);

      const importedDecks = (data.decks as Deck[]);
      const importedCards = (data.cards as Card[]).map(c => ({ ...c, flagged: c.flagged ?? false }));

      const dbDecks = importedDecks.map(d => deckToDb(d, userId));
      if (dbDecks.length > 0) {
        const { error } = await supabase.from('decks').insert(dbDecks);
        if (error) console.error('import-decks-error', error);
      }

      const dbCards = importedCards.map(c => cardToDb(c, userId));
      const batchSize = 100;
      for (let i = 0; i < dbCards.length; i += batchSize) {
        const batch = dbCards.slice(i, i + batchSize);
        const { error } = await supabase.from('cards').insert(batch);
        if (error) console.error('import-cards-batch-error', error);
      }

      if (data.settings) {
        const merged = { ...DEFAULT_SETTINGS, ...data.settings };
        await supabase.from('user_settings').upsert({ user_id: userId, settings: merged });
        setSettings(merged);
      }

      setDecks(importedDecks);
      setCards(importedCards);

      console.log('import-data-success');
      return true;
    } catch (error) {
      console.error('import-data-error', error);
      return false;
    } finally {
      setSyncing(false);
    }
  }, [userId]);

  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    cards.forEach(c => c.tags.forEach(t => tagSet.add(t)));
    return Array.from(tagSet).sort();
  }, [cards]);

  return {
    cards,
    decks,
    settings,
    sessions,
    loading,
    syncing,
    allTags,
    createDeck,
    createDynamicDeck,
    renameDeck,
    updateDeck,
    deleteDeck,
    createCard,
    updateCard,
    deleteCard,
    deleteCards,
    toggleSuspendCard,
    toggleFlagCard,
    suspendCards,
    unsuspendCards,
    reviewCard,
    getCardsByDeck,
    getDynamicDeckCards,
    getSubDecks,
    getDueCards,
    saveSettings,
    startSession,
    endSession,
    exportData,
    importData,
    installSampleDeck,
    refreshData: loadData,
  };
});
