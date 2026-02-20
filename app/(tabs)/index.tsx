import React, { memo, useCallback, useMemo, useState, useEffect } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  BookOpen,
  CalendarClock,
  Layers,
  Plus,
} from "lucide-react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { useTheme } from "../../contexts/theme-context";
import { ErrorBoundary } from "../../components/ErrorBoundary";
import { useFlashcards } from "../../contexts/flashcard-context";
import { calculateRetention, getForecast } from "../../utils/spaced-repetition";

export default function HomeScreen() {
  const { cards, decks, getDueCards, createDeck, createCard, settings, loading } = useFlashcards();
  const { colors, fontSize } = useTheme();
  const [dailyGoal, setDailyGoal] = useState<number>(80);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (!loading && decks.length === 0 && !initialized) {
      initializeSampleData();
      setInitialized(true);
    }
  }, [loading, decks.length, initialized]);

  const initializeSampleData = async () => {
    try {
      const deck1 = await createDeck('PreMa::Cardio', 'Cardiovascular system basics');
      const deck2 = await createDeck('PreMa::Neuro', 'Neurology fundamentals');
      const deck3 = await createDeck('Surgery::Trauma', 'Trauma surgery protocols');

      await createCard(deck1.id, 'Explain the Frank-Starling law.', 'Increased preload stretches myocardial fibers, increasing stroke volume until optimal sarcomere length is reached.', ['cardio', 'physiology'], undefined);
      await createCard(deck1.id, 'What are the phases of the cardiac cycle?', 'Diastole (ventricular filling) and Systole (ventricular contraction).', ['cardio'], undefined);
      await createCard(deck2.id, 'Name the 12 cranial nerves.', 'Olfactory, Optic, Oculomotor, Trochlear, Trigeminal, Abducens, Facial, Vestibulocochlear, Glossopharyngeal, Vagus, Accessory, Hypoglossal.', ['neuro', 'anatomy'], undefined);
      await createCard(deck3.id, 'What is the ABCDE approach in trauma?', 'Airway, Breathing, Circulation, Disability, Exposure.', ['trauma', 'emergency'], undefined);
    } catch (error) {
      console.error('init-sample-data-error', error);
    }
  };

  const dueCards = useMemo(() => getDueCards(), [getDueCards]);
  const totalDue = dueCards.length;
  const retention = useMemo(() => Math.round(calculateRetention(cards) * 100), [cards]);
  const forecast = useMemo(() => getForecast(cards, 7), [cards]);

  const deckStats = useMemo(() => {
    return decks.map(deck => {
      const deckCards = cards.filter(c => c.deckId === deck.id);
      const deckDue = deckCards.filter(c => c.dueDate <= Date.now() && !c.suspended);
      const newCount = deckDue.filter(c => c.state === 'new').length;
      const reviewCount = deckDue.filter(c => c.state !== 'new').length;
      return {
        deck,
        newCount,
        reviewCount,
        totalDue: deckDue.length,
      };
    }).filter(s => s.totalDue > 0);
  }, [decks, cards]);

  const handleActionPress = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (id === 'new') {
      router.push('/create-card' as any);
    } else if (id === 'review') {
      router.push('/review' as any);
    }
  }, []);

  const handleGoalBoost = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDailyGoal((prev) => Math.min(prev + 10, 200));
  }, []);

  const handleReviewPress = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/review' as any);
  }, []);

  const handleDeckPress = useCallback((deckId: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({ pathname: '/review', params: { deckId } } as any);
  }, []);

  const quickActions = [
    {
      id: "new",
      title: "New Card",
      subtitle: "Create flashcard",
      icon: Plus,
    },
    {
      id: "review",
      title: "Review All",
      subtitle: "Multi-deck session",
      icon: Layers,
    },
  ];

  const dayLabels = ['Today', 'Tmrw', 'D3', 'D4', 'D5', 'D6', 'D7'];
  const maxForecast = Math.max(...forecast, 1);

  return (
    <ErrorBoundary>
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        testID="home-scroll"
      >
        <View style={[styles.hero, { backgroundColor: colors.card, shadowColor: colors.shadow }]} testID="hero">
          <View style={styles.heroHeader}>
            <View style={styles.heroTitleWrap}>
              <Text style={[styles.heroTitle, { color: colors.text, fontSize: fontSize + 12 }]}>PreMa Flashcards</Text>
              <Text style={[styles.heroByline, { color: colors.tabIconDefault }]}>Dalsi Academy</Text>
            </View>
          </View>
          <Text style={[styles.heroSubtitle, { color: colors.slate, fontSize: fontSize - 1 }]}>
            Spaced repetition tuned for medical mastery with SM2 or FSRS scheduling,
            deck hierarchy, and cross-platform sync workflows.
          </Text>
          <View style={styles.heroStats}>
            <View style={[styles.heroStatCard, { backgroundColor: colors.cloud }]}>
              <Text style={[styles.heroStatValue, { color: colors.text }]}>{totalDue}</Text>
              <Text style={[styles.heroStatLabel, { color: colors.tabIconDefault }]}>Due today</Text>
            </View>
            <View style={[styles.heroStatCard, { backgroundColor: colors.cloud }]}>
              <Text style={[styles.heroStatValue, { color: colors.text }]}>{retention}%</Text>
              <Text style={[styles.heroStatLabel, { color: colors.tabIconDefault }]}>Retention</Text>
            </View>
            <View style={[styles.heroStatCard, { backgroundColor: colors.cloud }]}>
              <Text style={[styles.heroStatValue, { color: colors.text }]}>{dailyGoal}</Text>
              <Text style={[styles.heroStatLabel, { color: colors.tabIconDefault }]}>Daily goal</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={handleGoalBoost}
            testID="boost-goal"
            style={({ pressed }) => [
              styles.heroCta,
              { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <CalendarClock color="#fff" size={18} />
            <Text style={styles.heroCtaText}>Boost goal +10</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSize + 4 }]}>7-Day Forecast</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.tabIconDefault }]}>Cards due per day</Text>
          </View>
          <View style={[styles.forecastCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.forecastBars}>
              {forecast.map((count, i) => (
                <View key={i} style={styles.forecastBarWrap}>
                  <Text style={[styles.forecastCount, { color: colors.text }]}>{count}</Text>
                  <View style={[styles.forecastBar, { backgroundColor: colors.cloud }]}>
                    <View
                      style={[
                        styles.forecastBarFill,
                        {
                          height: `${Math.max(8, (count / maxForecast) * 100)}%`,
                          backgroundColor: i === 0 ? colors.palette.accent : colors.palette.mint,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.forecastLabel, { color: colors.tabIconDefault }]}>{dayLabels[i]}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSize + 4 }]}>Quick Actions</Text>
            <Text style={[styles.sectionSubtitle, { color: colors.tabIconDefault }]}>Create or review</Text>
          </View>
          <View style={styles.actionGrid}>
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Pressable
                  key={action.id}
                  accessibilityRole="button"
                  onPress={() => handleActionPress(action.id)}
                  testID={`action-${action.id}`}
                  style={({ pressed }) => [
                    styles.actionCard,
                    { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.88 : 1 },
                  ]}
                >
                  <View style={[styles.actionIconWrap, { backgroundColor: colors.mist }]}>
                    <Icon color={colors.tint} size={20} />
                  </View>
                  <Text style={[styles.actionTitle, { color: colors.text, fontSize }]}>{action.title}</Text>
                  <Text style={[styles.actionSubtitle, { color: colors.tabIconDefault }]}>{action.subtitle}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {deckStats.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text, fontSize: fontSize + 4 }]}>Decks Due</Text>
              <Text style={[styles.sectionSubtitle, { color: colors.tabIconDefault }]}>Tap to review</Text>
            </View>
            <FlatList
              data={deckStats}
              keyExtractor={(item) => item.deck.id}
              scrollEnabled={false}
              contentContainerStyle={styles.deckList}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => handleDeckPress(item.deck.id)}
                  testID={`deck-${item.deck.id}`}
                  style={({ pressed }) => [
                    styles.deckCard,
                    { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <View style={styles.deckHeader}>
                    <View>
                      <Text style={[styles.deckTitle, { color: colors.text, fontSize }]}>{item.deck.name}</Text>
                      <Text style={[styles.deckMeta, { color: colors.tabIconDefault }]}>
                        {item.newCount} new · {item.reviewCount} review
                      </Text>
                    </View>
                    <BookOpen color={colors.tint} size={18} />
                  </View>
                </Pressable>
              )}
            />
          </View>
        )}

        {dueCards.length > 0 && (
          <View style={styles.section}>
            <Pressable
              onPress={handleReviewPress}
              testID="start-review"
              style={({ pressed }) => [
                styles.reviewerCard,
                { backgroundColor: colors.tint, opacity: pressed ? 0.9 : 1 },
              ]}
            >
              <Text style={styles.reviewerPrompt}>Start Review Session</Text>
              <Text style={styles.reviewerHint}>{dueCards.length} cards ready for review</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  hero: {
    borderRadius: 24,
    padding: 20,
    gap: 16,
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  heroHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  heroTitleWrap: {
    flex: 1,
  },
  heroTitle: {
    fontWeight: "700" as const,
  },
  heroByline: {
    marginTop: 4,
    fontSize: 14,
  },
  heroSubtitle: {
    lineHeight: 22,
  },
  heroStats: {
    flexDirection: "row",
    gap: 12,
  },
  heroStatCard: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  heroStatValue: {
    fontSize: 18,
    fontWeight: "700" as const,
  },
  heroStatLabel: {
    marginTop: 4,
    fontSize: 12,
  },
  heroCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 14,
    justifyContent: "center",
  },
  heroCtaText: {
    color: "#fff",
    fontWeight: "700" as const,
    fontSize: 14,
  },
  section: {
    marginTop: 24,
    gap: 14,
  },
  sectionHeader: {
    gap: 4,
  },
  sectionTitle: {
    fontWeight: "700" as const,
  },
  sectionSubtitle: {
    fontSize: 13,
  },
  forecastCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  forecastBars: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    height: 120,
    gap: 6,
  },
  forecastBarWrap: {
    flex: 1,
    alignItems: "center",
    gap: 4,
    height: "100%",
    justifyContent: "flex-end",
  },
  forecastCount: {
    fontSize: 11,
    fontWeight: "600" as const,
  },
  forecastBar: {
    width: "100%",
    height: 80,
    borderRadius: 8,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  forecastBarFill: {
    width: "100%",
    borderRadius: 8,
    minHeight: 4,
  },
  forecastLabel: {
    fontSize: 10,
    fontWeight: "500" as const,
  },
  actionGrid: {
    flexDirection: "row",
    gap: 12,
  },
  actionCard: {
    flex: 1,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  actionIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTitle: {
    fontWeight: "700" as const,
  },
  actionSubtitle: {
    fontSize: 12,
  },
  deckList: {
    gap: 12,
  },
  deckCard: {
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    gap: 10,
  },
  deckHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  deckTitle: {
    fontWeight: "700" as const,
  },
  deckMeta: {
    marginTop: 4,
    fontSize: 12,
  },
  reviewerCard: {
    padding: 20,
    borderRadius: 22,
    gap: 8,
    alignItems: "center",
  },
  reviewerPrompt: {
    fontSize: 18,
    fontWeight: "700" as const,
    color: "#fff",
  },
  reviewerHint: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
  },
});
