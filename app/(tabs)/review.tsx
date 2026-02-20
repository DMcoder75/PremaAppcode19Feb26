import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  Dimensions,
  PanResponder,
  StatusBar,
  ScrollView,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Eye, CheckCircle, XCircle, Clock, SkipForward, Maximize, Minimize, Flag } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';

import { useTheme } from '../../contexts/theme-context';
import { useFlashcards } from '../../contexts/flashcard-context';
import { ReviewGrade } from '../../types/flashcard';
import { ErrorBoundary } from '../../components/ErrorBoundary';

const { width } = Dimensions.get('window');

export default function ReviewScreen() {
  const { deckId } = useLocalSearchParams<{ deckId?: string }>();
  const { getDueCards, reviewCard, startSession, endSession, settings, toggleSuspendCard, toggleFlagCard } = useFlashcards();
  const { colors, fontSize } = useTheme();

  const dueCards = useMemo(() => getDueCards(deckId), [getDueCards, deckId]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
  });
  const [answerTime, setAnswerTime] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [flipAnim] = useState(new Animated.Value(0));
  const panX = useRef(new Animated.Value(0)).current;
  const panY = useRef(new Animated.Value(0)).current;

  const currentCard = dueCards[currentIndex];
  const progress = dueCards.length > 0 ? (currentIndex + 1) / dueCards.length : 0;
  const totalReviewed = sessionStats.again + sessionStats.hard + sessionStats.good + sessionStats.easy;

  useEffect(() => {
    startSession();
  }, []);

  useEffect(() => {
    setAnswerTime(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setAnswerTime(prev => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex]);

  const handleFlip = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setShowAnswer(!showAnswer);
    Animated.spring(flipAnim, {
      toValue: showAnswer ? 0 : 1,
      useNativeDriver: true,
      friction: 8,
    }).start();
  }, [showAnswer, flipAnim]);

  const handleGrade = useCallback(async (grade: ReviewGrade) => {
    if (!currentCard) return;
    Haptics.notificationAsync(
      grade === 'again'
        ? Haptics.NotificationFeedbackType.Warning
        : Haptics.NotificationFeedbackType.Success
    );
    await reviewCard(currentCard.id, grade);
    const newStats = { ...sessionStats, [grade]: sessionStats[grade] + 1 };
    setSessionStats(newStats);

    if (currentIndex < dueCards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowAnswer(false);
      flipAnim.setValue(0);
      panX.setValue(0);
      panY.setValue(0);
    } else {
      endSession(dueCards.length, newStats);
      router.back();
    }
  }, [currentCard, currentIndex, dueCards.length, reviewCard, endSession, sessionStats, flipAnim, panX, panY]);

  const handleBury = useCallback(async () => {
    if (!currentCard) return;
    await toggleSuspendCard(currentCard.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (currentIndex < dueCards.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowAnswer(false);
      flipAnim.setValue(0);
    } else {
      endSession(totalReviewed, sessionStats);
      router.back();
    }
  }, [currentCard, currentIndex, dueCards.length, toggleSuspendCard, endSession, totalReviewed, sessionStats, flipAnim]);

  const handleFlag = useCallback(async () => {
    if (!currentCard) return;
    await toggleFlagCard(currentCard.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [currentCard, toggleFlagCard]);

  const panResponder = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponder: (_, gestureState) => {
      return Math.abs(gestureState.dx) > 20 || Math.abs(gestureState.dy) > 20;
    },
    onPanResponderMove: Animated.event(
      [null, { dx: panX, dy: panY }],
      { useNativeDriver: false }
    ),
    onPanResponderRelease: (_, gestureState) => {
      if (!showAnswer) {
        if (Math.abs(gestureState.dy) > 60 || Math.abs(gestureState.dx) > 60) {
          handleFlip();
        }
        Animated.spring(panX, { toValue: 0, useNativeDriver: true }).start();
        Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
        return;
      }
      if (gestureState.dx < -100) {
        handleGrade('again');
      } else if (gestureState.dx > 100) {
        handleGrade('easy');
      } else if (gestureState.dy < -80) {
        handleGrade('good');
      } else if (gestureState.dy > 80) {
        handleGrade('hard');
      } else {
        Animated.spring(panX, { toValue: 0, useNativeDriver: true }).start();
        Animated.spring(panY, { toValue: 0, useNativeDriver: true }).start();
      }
    },
  }), [showAnswer, handleFlip, handleGrade, panX, panY]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const toggleFullscreen = useCallback(() => {
    setFullscreen(prev => !prev);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  if (!currentCard) {
    return (
      <ErrorBoundary>
        <Stack.Screen options={{ title: 'Review', headerShown: true }} />
        <View style={[styles.emptyContainer, { backgroundColor: colors.background }]}>
          <CheckCircle color={colors.tint} size={64} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>All Done!</Text>
          <Text style={[styles.emptySubtitle, { color: colors.tabIconDefault }]}>
            No cards due for review right now.
          </Text>
          {totalReviewed > 0 && (
            <View style={[styles.sessionSummary, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Text style={[styles.sessionSummaryTitle, { color: colors.text }]}>Session Summary</Text>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.tabIconDefault }]}>Cards reviewed</Text>
                <Text style={[styles.summaryValue, { color: colors.text }]}>{totalReviewed}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.tabIconDefault }]}>Again</Text>
                <Text style={[styles.summaryValue, { color: colors.palette.rose }]}>{sessionStats.again}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.tabIconDefault }]}>Hard</Text>
                <Text style={[styles.summaryValue, { color: colors.palette.peach }]}>{sessionStats.hard}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: colors.tabIconDefault }]}>Good / Easy</Text>
                <Text style={[styles.summaryValue, { color: colors.palette.mint }]}>{sessionStats.good + sessionStats.easy}</Text>
              </View>
            </View>
          )}
          <Pressable
            onPress={() => router.back()}
            testID="back-button"
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Text style={styles.backButtonText}>Back to Home</Text>
          </Pressable>
        </View>
      </ErrorBoundary>
    );
  }

  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const backInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  return (
    <ErrorBoundary>
      <Stack.Screen options={{ title: fullscreen ? '' : `Review ${currentIndex + 1}/${dueCards.length}`, headerShown: !fullscreen }} />
      {fullscreen && <StatusBar hidden />}
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
          <Animated.View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: colors.tint }]} />
        </View>

        <View style={styles.topBar}>
          {settings.showAnswerTimer && (
            <View style={styles.timerRow}>
              <Clock color={colors.tabIconDefault} size={14} />
              <Text style={[styles.timerText, { color: colors.tabIconDefault }]}>{formatTime(answerTime)}</Text>
            </View>
          )}
          <View style={styles.topBarRight}>
            {fullscreen && (
              <Text style={[styles.progressText, { color: colors.tabIconDefault }]}>
                {currentIndex + 1}/{dueCards.length}
              </Text>
            )}
            <Pressable onPress={handleFlag} hitSlop={8} style={styles.topBarBtn}>
              <Flag color={currentCard.flagged ? colors.palette.rose : colors.tabIconDefault} size={18} fill={currentCard.flagged ? colors.palette.rose : 'transparent'} />
            </Pressable>
            <Pressable onPress={toggleFullscreen} hitSlop={8} style={styles.topBarBtn}>
              {fullscreen ? <Minimize color={colors.tabIconDefault} size={18} /> : <Maximize color={colors.tabIconDefault} size={18} />}
            </Pressable>
          </View>
        </View>

        <View style={styles.cardContainer} {...panResponder.panHandlers}>
          <Pressable onPress={handleFlip} style={styles.cardPressable} testID="flip-card">
            <Animated.View
              style={[
                styles.card,
                { backgroundColor: colors.card, shadowColor: colors.shadow, transform: [{ rotateY: frontInterpolate }, { translateX: panX }, { translateY: panY }] },
                showAnswer && styles.cardHidden,
              ]}
            >
              <ScrollView contentContainerStyle={styles.cardInner} showsVerticalScrollIndicator={false}>
                <Text style={[styles.cardLabel, { color: colors.tabIconDefault }]}>QUESTION</Text>
                {currentCard.imageUrl ? (
                  <Image
                    source={{ uri: currentCard.imageUrl }}
                    style={styles.cardImage}
                    contentFit="contain"
                  />
                ) : null}
                <Text style={[styles.cardText, { color: colors.text, fontSize: fontSize + 4 }]}>{currentCard.front}</Text>
                <View style={styles.flipHint}>
                  <Eye color={colors.tabIconDefault} size={18} />
                  <Text style={[styles.flipHintText, { color: colors.tabIconDefault }]}>Tap or swipe to reveal</Text>
                </View>
              </ScrollView>
            </Animated.View>

            <Animated.View
              style={[
                styles.card,
                { backgroundColor: colors.card, shadowColor: colors.shadow, transform: [{ rotateY: backInterpolate }, { translateX: panX }, { translateY: panY }] },
                !showAnswer && styles.cardHidden,
              ]}
            >
              <ScrollView contentContainerStyle={styles.cardInner} showsVerticalScrollIndicator={false}>
                <Text style={[styles.cardLabel, { color: colors.tabIconDefault }]}>ANSWER</Text>
                {currentCard.imageUrl ? (
                  <Image
                    source={{ uri: currentCard.imageUrl }}
                    style={styles.cardImage}
                    contentFit="contain"
                  />
                ) : null}
                <Text style={[styles.cardText, { color: colors.text, fontSize: fontSize + 4 }]}>{currentCard.back}</Text>
                {currentCard.tags.length > 0 && (
                  <View style={styles.tagsRow}>
                    {currentCard.tags.map(tag => (
                      <View key={tag} style={[styles.tag, { backgroundColor: colors.mist }]}>
                        <Text style={[styles.tagText, { color: colors.text }]}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </ScrollView>
            </Animated.View>
          </Pressable>
        </View>

        {showAnswer ? (
          <View style={styles.gradeSection}>
            <Text style={[styles.swipeHint, { color: colors.tabIconDefault }]}>
              Swipe: ← Again | ↑ Good | → Easy | ↓ Hard
            </Text>
            <View style={styles.buttonsContainer}>
              <Pressable
                onPress={() => handleGrade('again')}
                testID="grade-again"
                style={({ pressed }) => [
                  styles.gradeButton,
                  { backgroundColor: colors.palette.rose, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <XCircle color="#fff" size={20} />
                <Text style={styles.gradeButtonText}>Again</Text>
                <Text style={styles.gradeButtonSubtext}>{'<1m'}</Text>
              </Pressable>

              <Pressable
                onPress={() => handleGrade('hard')}
                testID="grade-hard"
                style={({ pressed }) => [
                  styles.gradeButton,
                  { backgroundColor: colors.palette.peach, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={styles.gradeButtonText}>Hard</Text>
                <Text style={styles.gradeButtonSubtext}>{'<6m'}</Text>
              </Pressable>

              <Pressable
                onPress={() => handleGrade('good')}
                testID="grade-good"
                style={({ pressed }) => [
                  styles.gradeButton,
                  { backgroundColor: colors.palette.mint, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <CheckCircle color="#fff" size={20} />
                <Text style={styles.gradeButtonText}>Good</Text>
                <Text style={styles.gradeButtonSubtext}>{`${Math.round(currentCard.interval || 1)}d`}</Text>
              </Pressable>

              <Pressable
                onPress={() => handleGrade('easy')}
                testID="grade-easy"
                style={({ pressed }) => [
                  styles.gradeButton,
                  { backgroundColor: colors.palette.accent, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={styles.gradeButtonText}>Easy</Text>
                <Text style={styles.gradeButtonSubtext}>{`${Math.round((currentCard.interval || 1) * 1.3)}d`}</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={handleBury}
              style={({ pressed }) => [styles.buryButton, { backgroundColor: colors.mist, opacity: pressed ? 0.85 : 1 }]}
            >
              <SkipForward color={colors.tabIconDefault} size={16} />
              <Text style={[styles.buryText, { color: colors.tabIconDefault }]}>Bury / Suspend</Text>
            </Pressable>
          </View>
        ) : null}

        {!fullscreen && (
          <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.palette.rose }]}>{sessionStats.again}</Text>
              <Text style={[styles.statLabel, { color: colors.tabIconDefault }]}>Again</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.palette.peach }]}>{sessionStats.hard}</Text>
              <Text style={[styles.statLabel, { color: colors.tabIconDefault }]}>Hard</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.palette.mint }]}>{sessionStats.good}</Text>
              <Text style={[styles.statLabel, { color: colors.tabIconDefault }]}>Good</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: colors.palette.accent }]}>{sessionStats.easy}</Text>
              <Text style={[styles.statLabel, { color: colors.tabIconDefault }]}>Easy</Text>
            </View>
          </View>
        )}
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressBar: {
    height: 4,
  },
  progressFill: {
    height: '100%',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBarBtn: {
    padding: 4,
  },
  progressText: {
    fontSize: 13,
    fontWeight: '600' as const,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '500' as const,
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  cardPressable: {
    width: width - 40,
    height: 360,
  },
  card: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 24,
    padding: 24,
    backfaceVisibility: 'hidden',
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 5,
  },
  cardInner: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  cardHidden: {
    opacity: 0,
  },
  cardLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  cardImage: {
    width: '100%',
    height: 120,
    borderRadius: 12,
  },
  cardText: {
    fontWeight: '600' as const,
    textAlign: 'center',
    lineHeight: 28,
  },
  flipHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  flipHintText: {
    fontSize: 13,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  tag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tagText: {
    fontSize: 11,
  },
  gradeSection: {
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 10,
  },
  swipeHint: {
    textAlign: 'center',
    fontSize: 11,
  },
  buttonsContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  gradeButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  gradeButtonText: {
    color: '#fff',
    fontWeight: '700' as const,
    fontSize: 13,
  },
  gradeButtonSubtext: {
    color: '#fff',
    fontSize: 10,
    opacity: 0.8,
  },
  buryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 10,
    borderRadius: 12,
  },
  buryText: {
    fontSize: 13,
    fontWeight: '500' as const,
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 12,
    borderTopWidth: 1,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700' as const,
  },
  statLabel: {
    fontSize: 11,
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 16,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700' as const,
  },
  emptySubtitle: {
    fontSize: 15,
    textAlign: 'center',
  },
  sessionSummary: {
    width: '100%',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 12,
    marginTop: 8,
  },
  sessionSummaryTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontSize: 14,
  },
  summaryValue: {
    fontSize: 16,
    fontWeight: '700' as const,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 12,
  },
  backButtonText: {
    color: '#fff',
    fontWeight: '700' as const,
    fontSize: 14,
  },
});
