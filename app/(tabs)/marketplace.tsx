import React, { memo, useCallback, useMemo, useState, useRef } from "react";
import {
  Alert,
  Animated,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
} from "react-native";
import {
  Search,
  Download,
  Check,
  Star,
  ChevronRight,
  Sparkles,
  BookOpen,
  Globe,
  Atom,
  Calculator,
  Landmark,
  Code,
  Map,
  Heart,
  Briefcase,
  LayoutGrid,
  Filter,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useTheme } from "../../contexts/theme-context";
import { useFlashcards } from "../../contexts/flashcard-context";
import { SAMPLE_DECKS, DECK_CATEGORIES, SampleDeck } from "../../mocks/sample-decks";
import { ErrorBoundary } from "../../components/ErrorBoundary";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ color: string; size: number }>> = {
  Grid: LayoutGrid,
  Globe: Globe,
  Atom: Atom,
  Calculator: Calculator,
  Landmark: Landmark,
  Code: Code,
  Map: Map,
  Heart: Heart,
  Briefcase: Briefcase,
};

const DIFFICULTY_COLORS: Record<string, string> = {
  beginner: '#38d9a9',
  intermediate: '#f5c542',
  advanced: '#ff6b6b',
};

const DeckCard = memo(({
  deck,
  isInstalled,
  isInstalling,
  onInstall,
  colors,
  fontSize,
}: {
  deck: SampleDeck;
  isInstalled: boolean;
  isInstalling: boolean;
  onInstall: (deck: SampleDeck) => void;
  colors: any;
  fontSize: number;
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 0.97,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  }, [scaleAnim]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[styles.deckCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        testID={`marketplace-deck-${deck.id}`}
      >
        <View style={styles.deckCardTop}>
          <View style={[styles.deckIconWrap, { backgroundColor: deck.color + '18' }]}>
            <Text style={styles.deckEmoji}>{deck.icon}</Text>
          </View>
          <View style={styles.deckCardInfo}>
            <Text style={[styles.deckName, { color: colors.text, fontSize }]} numberOfLines={1}>
              {deck.name}
            </Text>
            <Text style={[styles.deckDesc, { color: colors.slate }]} numberOfLines={2}>
              {deck.description}
            </Text>
          </View>
        </View>

        <View style={styles.deckMetaRow}>
          <View style={[styles.metaChip, { backgroundColor: colors.mist }]}>
            <BookOpen color={colors.slate} size={11} />
            <Text style={[styles.metaText, { color: colors.slate }]}>{deck.cards.length} cards</Text>
          </View>
          <View style={[styles.metaChip, { backgroundColor: DIFFICULTY_COLORS[deck.difficulty] + '18' }]}>
            <Text style={[styles.metaText, { color: DIFFICULTY_COLORS[deck.difficulty] }]}>
              {deck.difficulty}
            </Text>
          </View>
          {deck.featured && (
            <View style={[styles.metaChip, { backgroundColor: '#f5c542' + '18' }]}>
              <Star color="#f5c542" size={11} />
              <Text style={[styles.metaText, { color: '#f5c542' }]}>Featured</Text>
            </View>
          )}
        </View>

        <Pressable
          onPress={() => onInstall(deck)}
          disabled={isInstalled || isInstalling}
          style={({ pressed }) => [
            styles.installBtn,
            {
              backgroundColor: isInstalled
                ? colors.mist
                : isInstalling
                ? deck.color + '60'
                : deck.color,
              opacity: pressed && !isInstalled ? 0.85 : 1,
            },
          ]}
        >
          {isInstalled ? (
            <>
              <Check color={colors.slate} size={15} />
              <Text style={[styles.installBtnText, { color: colors.slate }]}>Installed</Text>
            </>
          ) : isInstalling ? (
            <Text style={styles.installBtnText}>Installing...</Text>
          ) : (
            <>
              <Download color="#fff" size={15} />
              <Text style={styles.installBtnText}>Add to Library</Text>
            </>
          )}
        </Pressable>
      </Pressable>
    </Animated.View>
  );
});

DeckCard.displayName = "DeckCard";

const FeaturedCard = memo(({
  deck,
  isInstalled,
  onInstall,
  colors,
}: {
  deck: SampleDeck;
  isInstalled: boolean;
  onInstall: (deck: SampleDeck) => void;
  colors: any;
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  }, [scaleAnim]);

  const handlePressOut = useCallback(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      speed: 50,
      bounciness: 4,
    }).start();
  }, [scaleAnim]);

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={() => !isInstalled && onInstall(deck)}
        style={[styles.featuredCard, { backgroundColor: deck.color + '14', borderColor: deck.color + '30' }]}
      >
        <View style={styles.featuredTop}>
          <Text style={styles.featuredEmoji}>{deck.icon}</Text>
          {isInstalled && (
            <View style={[styles.installedBadge, { backgroundColor: colors.mist }]}>
              <Check color={colors.slate} size={12} />
            </View>
          )}
        </View>
        <Text style={[styles.featuredName, { color: colors.text }]} numberOfLines={1}>
          {deck.name}
        </Text>
        <Text style={[styles.featuredMeta, { color: colors.slate }]}>
          {deck.cards.length} cards
        </Text>
      </Pressable>
    </Animated.View>
  );
});

FeaturedCard.displayName = "FeaturedCard";

export default function MarketplaceScreen() {
  const { decks, installSampleDeck } = useFlashcards();
  const { colors, fontSize } = useTheme();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [installingIds, setInstallingIds] = useState<Set<string>>(new Set());

  const installedNames = useMemo(() => {
    return new Set(decks.map(d => d.name));
  }, [decks]);

  const featuredDecks = useMemo(() => {
    return SAMPLE_DECKS.filter(d => d.featured);
  }, []);

  const filteredDecks = useMemo(() => {
    let results = SAMPLE_DECKS;
    if (selectedCategory !== 'all') {
      results = results.filter(d => d.category === selectedCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      results = results.filter(d =>
        d.name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q)
      );
    }
    return results;
  }, [selectedCategory, search]);

  const handleInstall = useCallback(async (deck: SampleDeck) => {
    if (installedNames.has(deck.name)) {
      Alert.alert('Already Installed', `"${deck.name}" is already in your library.`);
      return;
    }

    setInstallingIds(prev => new Set(prev).add(deck.id));
    try {
      const success = await installSampleDeck(deck);
      if (success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert('Deck Added!', `"${deck.name}" with ${deck.cards.length} cards has been added to your library.`);
      } else {
        Alert.alert('Already Exists', `A deck named "${deck.name}" already exists in your library.`);
      }
    } catch (error) {
      console.error('marketplace-install-error', error);
      Alert.alert('Error', 'Failed to install deck. Please try again.');
    } finally {
      setInstallingIds(prev => {
        const next = new Set(prev);
        next.delete(deck.id);
        return next;
      });
    }
  }, [installedNames, installSampleDeck]);

  const renderCategoryChip = useCallback((cat: typeof DECK_CATEGORIES[number]) => {
    const IconComponent = CATEGORY_ICONS[cat.icon];
    const isActive = selectedCategory === cat.id;

    return (
      <Pressable
        key={cat.id}
        onPress={() => {
          setSelectedCategory(cat.id);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }}
        style={[
          styles.categoryChip,
          {
            backgroundColor: isActive ? cat.color : colors.mist,
            borderColor: isActive ? cat.color : colors.border,
          },
        ]}
      >
        {IconComponent && <IconComponent color={isActive ? '#fff' : colors.slate} size={13} />}
        <Text style={[styles.categoryText, { color: isActive ? '#fff' : colors.text }]}>
          {cat.name}
        </Text>
      </Pressable>
    );
  }, [selectedCategory, colors]);

  const renderDeckItem = useCallback(({ item }: { item: SampleDeck }) => (
    <DeckCard
      deck={item}
      isInstalled={installedNames.has(item.name)}
      isInstalling={installingIds.has(item.id)}
      onInstall={handleInstall}
      colors={colors}
      fontSize={fontSize}
    />
  ), [installedNames, installingIds, handleInstall, colors, fontSize]);

  const ListHeaderComponent = useMemo(() => (
    <>
      <View style={styles.heroSection}>
        <View style={styles.heroTop}>
          <View style={[styles.heroIconWrap, { backgroundColor: colors.tint + '15' }]}>
            <Sparkles color={colors.tint} size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.heroTitle, { color: colors.text }]}>Deck Marketplace</Text>
            <Text style={[styles.heroSubtitle, { color: colors.slate }]}>
              Pre-built decks ready to study — just tap to add
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.searchSection}>
        <View style={[styles.searchBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Search color={colors.slate} size={18} />
          <TextInput
            placeholder="Search decks..."
            placeholderTextColor={colors.tabIconDefault}
            style={[styles.searchInput, { color: colors.text }]}
            value={search}
            onChangeText={setSearch}
            testID="marketplace-search"
          />
        </View>
      </View>

      {!search.trim() && (
        <View style={styles.featuredSection}>
          <View style={styles.sectionHeader}>
            <Star color="#f5c542" size={16} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Featured</Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredScroll}
          >
            {featuredDecks.map(deck => (
              <FeaturedCard
                key={deck.id}
                deck={deck}
                isInstalled={installedNames.has(deck.name)}
                onInstall={handleInstall}
                colors={colors}
              />
            ))}
          </ScrollView>
        </View>
      )}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesScroll}
      >
        {DECK_CATEGORIES.map(renderCategoryChip)}
      </ScrollView>

      <View style={styles.sectionHeader2}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {selectedCategory === 'all' ? 'All Decks' : DECK_CATEGORIES.find(c => c.id === selectedCategory)?.name ?? 'Decks'}
        </Text>
        <Text style={[styles.deckCount, { color: colors.slate }]}>
          {filteredDecks.length} {filteredDecks.length === 1 ? 'deck' : 'decks'}
        </Text>
      </View>
    </>
  ), [search, selectedCategory, featuredDecks, filteredDecks.length, installedNames, handleInstall, colors, renderCategoryChip, fontSize]);

  return (
    <ErrorBoundary>
      <View style={[styles.container, { backgroundColor: colors.background }]} testID="marketplace-root">
        <FlatList
          data={filteredDecks}
          keyExtractor={(item) => item.id}
          renderItem={renderDeckItem}
          ListHeaderComponent={ListHeaderComponent}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>No decks found</Text>
              <Text style={[styles.emptySubtitle, { color: colors.slate }]}>
                Try a different search or category
              </Text>
            </View>
          }
        />
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingBottom: 24,
  },
  heroSection: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800' as const,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  searchSection: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  featuredSection: {
    paddingBottom: 6,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  sectionHeader2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
  },
  deckCount: {
    fontSize: 13,
  },
  featuredScroll: {
    paddingHorizontal: 20,
    gap: 12,
  },
  featuredCard: {
    width: 130,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 8,
  },
  featuredTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  featuredEmoji: {
    fontSize: 32,
  },
  installedBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredName: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
  featuredMeta: {
    fontSize: 11,
  },
  categoriesScroll: {
    paddingHorizontal: 20,
    gap: 8,
    paddingVertical: 4,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600' as const,
  },
  deckCard: {
    marginHorizontal: 20,
    marginBottom: 12,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 12,
  },
  deckCardTop: {
    flexDirection: 'row',
    gap: 14,
  },
  deckIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deckEmoji: {
    fontSize: 26,
  },
  deckCardInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 3,
  },
  deckName: {
    fontWeight: '700' as const,
  },
  deckDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  deckMetaRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600' as const,
  },
  installBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 14,
  },
  installBtnText: {
    color: '#fff',
    fontWeight: '700' as const,
    fontSize: 14,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
  },
  emptySubtitle: {
    fontSize: 13,
  },
});
