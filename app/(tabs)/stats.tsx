import React, { useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from 'react-native';
import { TrendingUp, Target, Award, Zap, ChevronDown } from 'lucide-react-native';

import { useTheme } from '../../contexts/theme-context';
import { useFlashcards } from '../../contexts/flashcard-context';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { calculateRetention, getForecast } from '../../utils/spaced-repetition';

export default function StatsScreen() {
  const { cards, decks, sessions, getCardsByDeck } = useFlashcards();
  const { colors, fontSize } = useTheme();
  const [selectedDeckId, setSelectedDeckId] = useState<string | null>(null);
  const [showDeckPicker, setShowDeckPicker] = useState(false);

  const filteredCards = useMemo(() => {
    if (!selectedDeckId) return cards;
    return getCardsByDeck(selectedDeckId);
  }, [cards, selectedDeckId, getCardsByDeck]);

  const stats = useMemo(() => {
    const totalCards = filteredCards.length;
    const newCards = filteredCards.filter(c => c.state === 'new').length;
    const learningCards = filteredCards.filter(c => c.state === 'learning' || c.state === 'relearning').length;
    const reviewCards = filteredCards.filter(c => c.state === 'review').length;
    const matureCards = filteredCards.filter(c => c.interval >= 21).length;
    const retention = calculateRetention(filteredCards);

    const totalLapses = filteredCards.reduce((sum, c) => sum + c.lapses, 0);
    const reviewedCards = filteredCards.filter(c => c.lastReviewed).length;
    const lapseRate = reviewedCards > 0 ? totalLapses / reviewedCards : 0;

    const today = new Date().setHours(0, 0, 0, 0);
    const todaySessions = sessions.filter(s => s.startTime >= today);
    const todayCards = todaySessions.reduce((sum, s) => sum + s.cardsReviewed, 0);

    const last7Days = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weekSessions = sessions.filter(s => s.startTime >= last7Days);
    const weekCards = weekSessions.reduce((sum, s) => sum + s.cardsReviewed, 0);

    const avgTimePerSession = sessions.length > 0
      ? sessions.reduce((sum, s) => sum + ((s.endTime || s.startTime) - s.startTime), 0) / sessions.length / 1000
      : 0;

    return {
      totalCards,
      newCards,
      learningCards,
      reviewCards,
      matureCards,
      retention: Math.round(retention * 100),
      lapseRate: Math.round(lapseRate * 100),
      todayCards,
      weekCards,
      totalDecks: decks.length,
      totalSessions: sessions.length,
      avgTimePerSession: Math.round(avgTimePerSession),
    };
  }, [filteredCards, decks, sessions]);

  const forecast = useMemo(() => getForecast(filteredCards, 7), [filteredCards]);
  const maxForecast = Math.max(...forecast, 1);
  const dayLabels = ['Today', 'Tmrw', 'D3', 'D4', 'D5', 'D6', 'D7'];

  const distributionTotal = stats.newCards + stats.learningCards + stats.reviewCards + stats.matureCards;
  const getPercent = (val: number) => distributionTotal > 0 ? Math.round((val / distributionTotal) * 100) : 0;

  const weeklyActivity = useMemo(() => {
    const days: number[] = [];
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    for (let i = 6; i >= 0; i--) {
      const dayStart = now - i * dayMs;
      const dayEnd = dayStart + dayMs;
      const count = sessions
        .filter(s => s.startTime >= dayStart && s.startTime < dayEnd)
        .reduce((sum, s) => sum + s.cardsReviewed, 0);
      days.push(count);
    }
    return days;
  }, [sessions]);

  const maxWeekly = Math.max(...weeklyActivity, 1);
  const weekDayLabels = ['6d', '5d', '4d', '3d', '2d', 'Yest', 'Today'];

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  const toggleDeckPicker = useCallback(() => {
    setShowDeckPicker(prev => !prev);
  }, []);

  const selectDeck = useCallback((deckId: string | null) => {
    setSelectedDeckId(deckId);
    setShowDeckPicker(false);
  }, []);

  return (
    <ErrorBoundary>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.heroIcon, { backgroundColor: colors.mist }]}>
            <TrendingUp color={colors.tint} size={28} />
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Your Progress</Text>

          <Pressable
            onPress={toggleDeckPicker}
            style={[styles.deckSelector, { backgroundColor: colors.card, borderColor: colors.border }]}
          >
            <Text style={[styles.deckSelectorText, { color: colors.text }]}>
              {selectedDeckId ? decks.find(d => d.id === selectedDeckId)?.name ?? 'All Decks' : 'All Decks'}
            </Text>
            <ChevronDown color={colors.tabIconDefault} size={16} />
          </Pressable>

          {showDeckPicker && (
            <View style={[styles.deckPickerDropdown, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Pressable onPress={() => selectDeck(null)} style={[styles.deckPickerItem, { borderBottomColor: colors.border }]}>
                <Text style={[styles.deckPickerItemText, { color: !selectedDeckId ? colors.tint : colors.text }]}>All Decks</Text>
              </Pressable>
              {decks.map(deck => (
                <Pressable
                  key={deck.id}
                  onPress={() => selectDeck(deck.id)}
                  style={[styles.deckPickerItem, { borderBottomColor: colors.border }]}
                >
                  <Text style={[styles.deckPickerItemText, { color: selectedDeckId === deck.id ? colors.tint : colors.text }]}>
                    {deck.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Overview</Text>
          <View style={styles.overviewGrid}>
            <View style={[styles.overviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Target color={colors.palette.accent} size={22} />
              <Text style={[styles.overviewValue, { color: colors.text }]}>{stats.totalCards}</Text>
              <Text style={[styles.overviewLabel, { color: colors.tabIconDefault }]}>Total Cards</Text>
            </View>
            <View style={[styles.overviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Award color={colors.palette.gold} size={22} />
              <Text style={[styles.overviewValue, { color: colors.text }]}>{stats.matureCards}</Text>
              <Text style={[styles.overviewLabel, { color: colors.tabIconDefault }]}>Mature</Text>
            </View>
            <View style={[styles.overviewCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Zap color={colors.palette.mint} size={22} />
              <Text style={[styles.overviewValue, { color: colors.text }]}>{stats.todayCards}</Text>
              <Text style={[styles.overviewLabel, { color: colors.tabIconDefault }]}>Today</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Card Distribution</Text>
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.barChartRow}>
              <View style={styles.barChartItem}>
                <View style={[styles.barChartBarBg, { backgroundColor: colors.cloud }]}>
                  <View style={[styles.barChartBarFill, { height: `${getPercent(stats.newCards)}%`, backgroundColor: colors.palette.accent }]} />
                </View>
                <Text style={[styles.barChartValue, { color: colors.text }]}>{stats.newCards}</Text>
                <Text style={[styles.barChartLabel, { color: colors.tabIconDefault }]}>New</Text>
              </View>
              <View style={styles.barChartItem}>
                <View style={[styles.barChartBarBg, { backgroundColor: colors.cloud }]}>
                  <View style={[styles.barChartBarFill, { height: `${getPercent(stats.learningCards)}%`, backgroundColor: colors.palette.peach }]} />
                </View>
                <Text style={[styles.barChartValue, { color: colors.text }]}>{stats.learningCards}</Text>
                <Text style={[styles.barChartLabel, { color: colors.tabIconDefault }]}>Learning</Text>
              </View>
              <View style={styles.barChartItem}>
                <View style={[styles.barChartBarBg, { backgroundColor: colors.cloud }]}>
                  <View style={[styles.barChartBarFill, { height: `${getPercent(stats.reviewCards)}%`, backgroundColor: colors.palette.mint }]} />
                </View>
                <Text style={[styles.barChartValue, { color: colors.text }]}>{stats.reviewCards}</Text>
                <Text style={[styles.barChartLabel, { color: colors.tabIconDefault }]}>Review</Text>
              </View>
              <View style={styles.barChartItem}>
                <View style={[styles.barChartBarBg, { backgroundColor: colors.cloud }]}>
                  <View style={[styles.barChartBarFill, { height: `${getPercent(stats.matureCards)}%`, backgroundColor: colors.palette.gold }]} />
                </View>
                <Text style={[styles.barChartValue, { color: colors.text }]}>{stats.matureCards}</Text>
                <Text style={[styles.barChartLabel, { color: colors.tabIconDefault }]}>Mature</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Performance</Text>
          <View style={styles.performanceGrid}>
            <View style={[styles.performanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.performanceValue, { color: colors.palette.mint }]}>{stats.retention}%</Text>
              <Text style={[styles.performanceLabel, { color: colors.tabIconDefault }]}>Retention Rate</Text>
              <View style={[styles.performanceBar, { backgroundColor: colors.cloud }]}>
                <View
                  style={[
                    styles.performanceBarFill,
                    { width: `${stats.retention}%`, backgroundColor: colors.palette.mint },
                  ]}
                />
              </View>
            </View>
            <View style={[styles.performanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.performanceValue, { color: colors.palette.rose }]}>{stats.lapseRate}%</Text>
              <Text style={[styles.performanceLabel, { color: colors.tabIconDefault }]}>Lapse Rate</Text>
              <View style={[styles.performanceBar, { backgroundColor: colors.cloud }]}>
                <View
                  style={[
                    styles.performanceBarFill,
                    { width: `${Math.min(stats.lapseRate, 100)}%`, backgroundColor: colors.palette.rose },
                  ]}
                />
              </View>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>7-Day Forecast</Text>
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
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
                          backgroundColor: i === 0 ? colors.palette.accent : colors.tint,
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
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Weekly Activity</Text>
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.forecastBars}>
              {weeklyActivity.map((count, i) => (
                <View key={i} style={styles.forecastBarWrap}>
                  <Text style={[styles.forecastCount, { color: colors.text }]}>{count}</Text>
                  <View style={[styles.forecastBar, { backgroundColor: colors.cloud }]}>
                    <View
                      style={[
                        styles.forecastBarFill,
                        {
                          height: `${Math.max(8, (count / maxWeekly) * 100)}%`,
                          backgroundColor: colors.palette.mint,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.forecastLabel, { color: colors.tabIconDefault }]}>{weekDayLabels[i]}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Activity Summary</Text>
          <View style={[styles.activityCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.activityRow}>
              <Text style={[styles.activityLabel, { color: colors.tabIconDefault }]}>Today</Text>
              <Text style={[styles.activityValue, { color: colors.text }]}>{stats.todayCards} cards</Text>
            </View>
            <View style={styles.activityRow}>
              <Text style={[styles.activityLabel, { color: colors.tabIconDefault }]}>This Week</Text>
              <Text style={[styles.activityValue, { color: colors.text }]}>{stats.weekCards} cards</Text>
            </View>
            <View style={styles.activityRow}>
              <Text style={[styles.activityLabel, { color: colors.tabIconDefault }]}>Total Sessions</Text>
              <Text style={[styles.activityValue, { color: colors.text }]}>{stats.totalSessions}</Text>
            </View>
            <View style={styles.activityRow}>
              <Text style={[styles.activityLabel, { color: colors.tabIconDefault }]}>Avg. Session Time</Text>
              <Text style={[styles.activityValue, { color: colors.text }]}>{formatTime(stats.avgTimePerSession)}</Text>
            </View>
          </View>
        </View>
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
    alignItems: 'center',
    paddingVertical: 24,
    gap: 12,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
  },
  deckSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  deckSelectorText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  deckPickerDropdown: {
    width: '100%',
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
  },
  deckPickerItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  deckPickerItemText: {
    fontSize: 14,
    fontWeight: '500' as const,
  },
  section: {
    marginTop: 24,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
  },
  overviewGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  overviewCard: {
    flex: 1,
    borderRadius: 20,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  overviewValue: {
    fontSize: 24,
    fontWeight: '700' as const,
  },
  overviewLabel: {
    fontSize: 12,
  },
  chartCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
  },
  barChartRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 140,
    gap: 8,
  },
  barChartItem: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    height: '100%',
    justifyContent: 'flex-end',
  },
  barChartBarBg: {
    width: '80%',
    height: 90,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barChartBarFill: {
    width: '100%',
    borderRadius: 8,
    minHeight: 4,
  },
  barChartValue: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
  barChartLabel: {
    fontSize: 11,
  },
  performanceGrid: {
    gap: 12,
  },
  performanceCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 8,
  },
  performanceValue: {
    fontSize: 32,
    fontWeight: '700' as const,
  },
  performanceLabel: {
    fontSize: 14,
  },
  performanceBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginTop: 4,
  },
  performanceBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  forecastBars: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
    gap: 6,
  },
  forecastBarWrap: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    height: '100%',
    justifyContent: 'flex-end',
  },
  forecastCount: {
    fontSize: 11,
    fontWeight: '600' as const,
  },
  forecastBar: {
    width: '100%',
    height: 80,
    borderRadius: 8,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  forecastBarFill: {
    width: '100%',
    borderRadius: 8,
    minHeight: 4,
  },
  forecastLabel: {
    fontSize: 10,
    fontWeight: '500' as const,
  },
  activityCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  activityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  activityLabel: {
    fontSize: 14,
  },
  activityValue: {
    fontSize: 16,
    fontWeight: '600' as const,
  },
});
