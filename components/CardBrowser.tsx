import React, { useState, useCallback, useMemo, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Modal,
  Alert,
} from 'react-native';
import {
  Search,
  Filter,
  Edit3,
  Trash2,
  Flag,
  Pause,
  Play,
  X,
  CheckSquare,
  Square,
  ChevronDown,
} from 'lucide-react-native';
import { router } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';

import { useTheme } from '../contexts/theme-context';
import { useFlashcards } from '../contexts/flashcard-context';
import { Card, CardState } from '../types/flashcard';

type FilterState = {
  state: CardState | 'all';
  suspended: 'all' | 'yes' | 'no';
  flagged: 'all' | 'yes' | 'no';
  tag: string;
};

const CardItem = memo(({
  card,
  isSelected,
  selectionMode,
  onToggleSelect,
  onEdit,
  onToggleSuspend,
  onToggleFlag,
  onDelete,
  colors,
  fontSize,
}: {
  card: Card;
  isSelected: boolean;
  selectionMode: boolean;
  onToggleSelect: (id: string) => void;
  onEdit: (card: Card) => void;
  onToggleSuspend: (id: string) => void;
  onToggleFlag: (id: string) => void;
  onDelete: (id: string) => void;
  colors: any;
  fontSize: number;
}) => {
  const stateColor = card.state === 'new' ? colors.palette.accent
    : card.state === 'learning' ? colors.palette.peach
    : card.state === 'review' ? colors.palette.mint
    : colors.palette.rose;

  return (
    <Pressable
      onPress={() => selectionMode ? onToggleSelect(card.id) : onEdit(card)}
      onLongPress={() => onToggleSelect(card.id)}
      style={({ pressed }) => [
        styles.cardItem,
        {
          backgroundColor: isSelected ? colors.mist : colors.card,
          borderColor: isSelected ? colors.tint : colors.border,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      <View style={styles.cardItemHeader}>
        {selectionMode && (
          <View style={styles.checkboxWrap}>
            {isSelected ? (
              <CheckSquare color={colors.tint} size={20} />
            ) : (
              <Square color={colors.tabIconDefault} size={20} />
            )}
          </View>
        )}
        <View style={styles.cardItemContent}>
          <Text
            style={[styles.cardFront, { color: colors.text, fontSize: fontSize - 1 }]}
            numberOfLines={2}
          >
            {card.front}
          </Text>
          <Text
            style={[styles.cardBack, { color: colors.tabIconDefault }]}
            numberOfLines={1}
          >
            {card.back}
          </Text>
        </View>
        {card.imageUrl ? (
          <Image
            source={{ uri: card.imageUrl }}
            style={styles.cardThumb}
            contentFit="cover"
          />
        ) : null}
      </View>

      <View style={styles.cardItemFooter}>
        <View style={[styles.stateBadge, { backgroundColor: stateColor + '20' }]}>
          <View style={[styles.stateDot, { backgroundColor: stateColor }]} />
          <Text style={[styles.stateText, { color: stateColor }]}>{card.state}</Text>
        </View>
        {card.suspended && (
          <View style={[styles.statusBadge, { backgroundColor: colors.palette.peach + '20' }]}>
            <Pause color={colors.palette.peach} size={10} />
            <Text style={[styles.statusText, { color: colors.palette.peach }]}>Suspended</Text>
          </View>
        )}
        {card.flagged && (
          <View style={[styles.statusBadge, { backgroundColor: colors.palette.rose + '20' }]}>
            <Flag color={colors.palette.rose} size={10} />
            <Text style={[styles.statusText, { color: colors.palette.rose }]}>Flagged</Text>
          </View>
        )}
        {card.tags.length > 0 && (
          <Text style={[styles.tagPreview, { color: colors.tabIconDefault }]} numberOfLines={1}>
            {card.tags.slice(0, 2).join(', ')}
          </Text>
        )}
        <View style={styles.cardItemActions}>
          <Pressable onPress={() => onToggleFlag(card.id)} hitSlop={8}>
            <Flag color={card.flagged ? colors.palette.rose : colors.tabIconDefault} size={14} />
          </Pressable>
          <Pressable onPress={() => onToggleSuspend(card.id)} hitSlop={8}>
            {card.suspended ? <Play color={colors.palette.mint} size={14} /> : <Pause color={colors.tabIconDefault} size={14} />}
          </Pressable>
          <Pressable onPress={() => onEdit(card)} hitSlop={8}>
            <Edit3 color={colors.tint} size={14} />
          </Pressable>
          <Pressable onPress={() => onDelete(card.id)} hitSlop={8}>
            <Trash2 color={colors.palette.rose} size={14} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
});

CardItem.displayName = 'CardItem';

export default function CardBrowser({ deckId }: { deckId?: string }) {
  const { cards, decks, getCardsByDeck, deleteCard, deleteCards, toggleSuspendCard, toggleFlagCard, suspendCards, unsuspendCards, allTags } = useFlashcards();
  const { colors, fontSize } = useTheme();

  const [search, setSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState<FilterState>({
    state: 'all',
    suspended: 'all',
    flagged: 'all',
    tag: '',
  });

  const selectionMode = selectedIds.size > 0;

  const baseCards = useMemo(() => {
    if (deckId) return getCardsByDeck(deckId);
    return cards;
  }, [deckId, cards, getCardsByDeck]);

  const filteredCards = useMemo(() => {
    let result = baseCards;
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(c =>
        c.front.toLowerCase().includes(q) ||
        c.back.toLowerCase().includes(q) ||
        c.tags.some(t => t.toLowerCase().includes(q))
      );
    }
    if (filter.state !== 'all') {
      result = result.filter(c => c.state === filter.state);
    }
    if (filter.suspended !== 'all') {
      result = result.filter(c => c.suspended === (filter.suspended === 'yes'));
    }
    if (filter.flagged !== 'all') {
      result = result.filter(c => c.flagged === (filter.flagged === 'yes'));
    }
    if (filter.tag) {
      result = result.filter(c => c.tags.some(t => t.toLowerCase().includes(filter.tag.toLowerCase())));
    }
    return result;
  }, [baseCards, search, filter]);

  const handleEdit = useCallback((card: Card) => {
    router.push({ pathname: '/create-card', params: { cardId: card.id, deckId: card.deckId } } as any);
  }, []);

  const handleDelete = useCallback((cardId: string) => {
    Alert.alert('Delete Card', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteCard(cardId);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  }, [deleteCard]);

  const handleToggleSelect = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleBulkDelete = useCallback(() => {
    Alert.alert('Delete Cards', `Delete ${selectedIds.size} selected cards?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteCards(Array.from(selectedIds));
          setSelectedIds(new Set());
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  }, [selectedIds, deleteCards]);

  const handleBulkSuspend = useCallback(async () => {
    await suspendCards(Array.from(selectedIds));
    setSelectedIds(new Set());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [selectedIds, suspendCards]);

  const handleBulkUnsuspend = useCallback(async () => {
    await unsuspendCards(Array.from(selectedIds));
    setSelectedIds(new Set());
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [selectedIds, unsuspendCards]);

  const handleSelectAll = useCallback(() => {
    if (selectedIds.size === filteredCards.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredCards.map(c => c.id)));
    }
  }, [filteredCards, selectedIds.size]);

  const clearFilters = useCallback(() => {
    setFilter({ state: 'all', suspended: 'all', flagged: 'all', tag: '' });
    setShowFilters(false);
  }, []);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filter.state !== 'all') count++;
    if (filter.suspended !== 'all') count++;
    if (filter.flagged !== 'all') count++;
    if (filter.tag) count++;
    return count;
  }, [filter]);

  const renderItem = useCallback(({ item }: { item: Card }) => (
    <CardItem
      card={item}
      isSelected={selectedIds.has(item.id)}
      selectionMode={selectionMode}
      onToggleSelect={handleToggleSelect}
      onEdit={handleEdit}
      onToggleSuspend={toggleSuspendCard}
      onToggleFlag={toggleFlagCard}
      onDelete={handleDelete}
      colors={colors}
      fontSize={fontSize}
    />
  ), [selectedIds, selectionMode, handleToggleSelect, handleEdit, toggleSuspendCard, toggleFlagCard, handleDelete, colors, fontSize]);

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <View style={[styles.searchWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Search color={colors.tabIconDefault} size={16} />
          <TextInput
            style={[styles.searchInput, { color: colors.text }]}
            placeholder="Search cards..."
            placeholderTextColor={colors.tabIconDefault}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <Pressable
          onPress={() => setShowFilters(true)}
          style={[styles.filterBtn, { backgroundColor: activeFilterCount > 0 ? colors.tint : colors.card, borderColor: colors.border }]}
        >
          <Filter color={activeFilterCount > 0 ? '#fff' : colors.tabIconDefault} size={16} />
          {activeFilterCount > 0 && (
            <Text style={styles.filterBadge}>{activeFilterCount}</Text>
          )}
        </Pressable>
      </View>

      {selectionMode && (
        <View style={[styles.bulkBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Pressable onPress={handleSelectAll} style={styles.bulkAction}>
            <CheckSquare color={colors.tint} size={16} />
            <Text style={[styles.bulkText, { color: colors.tint }]}>
              {selectedIds.size === filteredCards.length ? 'Deselect All' : 'Select All'}
            </Text>
          </Pressable>
          <Text style={[styles.bulkCount, { color: colors.text }]}>{selectedIds.size} selected</Text>
          <View style={styles.bulkActions}>
            <Pressable onPress={handleBulkSuspend} style={[styles.bulkBtn, { backgroundColor: colors.palette.peach + '20' }]}>
              <Pause color={colors.palette.peach} size={14} />
            </Pressable>
            <Pressable onPress={handleBulkUnsuspend} style={[styles.bulkBtn, { backgroundColor: colors.palette.mint + '20' }]}>
              <Play color={colors.palette.mint} size={14} />
            </Pressable>
            <Pressable onPress={handleBulkDelete} style={[styles.bulkBtn, { backgroundColor: colors.palette.rose + '20' }]}>
              <Trash2 color={colors.palette.rose} size={14} />
            </Pressable>
            <Pressable onPress={() => setSelectedIds(new Set())} style={[styles.bulkBtn, { backgroundColor: colors.mist }]}>
              <X color={colors.tabIconDefault} size={14} />
            </Pressable>
          </View>
        </View>
      )}

      <Text style={[styles.resultCount, { color: colors.tabIconDefault }]}>
        {filteredCards.length} card{filteredCards.length !== 1 ? 's' : ''}
      </Text>

      <FlatList
        data={filteredCards}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>No cards found</Text>
            <Text style={[styles.emptySubtitle, { color: colors.tabIconDefault }]}>
              {search || activeFilterCount > 0 ? 'Try different filters' : 'Create some cards first'}
            </Text>
          </View>
        }
      />

      <Modal visible={showFilters} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Filters</Text>
              <Pressable onPress={() => setShowFilters(false)}>
                <X color={colors.tabIconDefault} size={24} />
              </Pressable>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: colors.text }]}>Card State</Text>
              <View style={styles.filterChips}>
                {(['all', 'new', 'learning', 'review', 'relearning'] as const).map(s => (
                  <Pressable
                    key={s}
                    onPress={() => setFilter(f => ({ ...f, state: s }))}
                    style={[
                      styles.filterChip,
                      { backgroundColor: filter.state === s ? colors.tint : colors.mist },
                    ]}
                  >
                    <Text style={[styles.filterChipText, { color: filter.state === s ? '#fff' : colors.text }]}>
                      {s === 'all' ? 'All' : s.charAt(0).toUpperCase() + s.slice(1)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: colors.text }]}>Suspended</Text>
              <View style={styles.filterChips}>
                {(['all', 'yes', 'no'] as const).map(s => (
                  <Pressable
                    key={s}
                    onPress={() => setFilter(f => ({ ...f, suspended: s }))}
                    style={[
                      styles.filterChip,
                      { backgroundColor: filter.suspended === s ? colors.tint : colors.mist },
                    ]}
                  >
                    <Text style={[styles.filterChipText, { color: filter.suspended === s ? '#fff' : colors.text }]}>
                      {s === 'all' ? 'All' : s === 'yes' ? 'Suspended' : 'Active'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: colors.text }]}>Flagged</Text>
              <View style={styles.filterChips}>
                {(['all', 'yes', 'no'] as const).map(s => (
                  <Pressable
                    key={s}
                    onPress={() => setFilter(f => ({ ...f, flagged: s }))}
                    style={[
                      styles.filterChip,
                      { backgroundColor: filter.flagged === s ? colors.tint : colors.mist },
                    ]}
                  >
                    <Text style={[styles.filterChipText, { color: filter.flagged === s ? '#fff' : colors.text }]}>
                      {s === 'all' ? 'All' : s === 'yes' ? 'Flagged' : 'Unflagged'}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: colors.text }]}>Tag</Text>
              <TextInput
                style={[styles.filterTagInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                placeholder="Filter by tag..."
                placeholderTextColor={colors.tabIconDefault}
                value={filter.tag}
                onChangeText={(v) => setFilter(f => ({ ...f, tag: v }))}
              />
              {allTags.length > 0 && (
                <View style={styles.filterChips}>
                  {allTags.slice(0, 8).map(tag => (
                    <Pressable
                      key={tag}
                      onPress={() => setFilter(f => ({ ...f, tag }))}
                      style={[
                        styles.filterChip,
                        { backgroundColor: filter.tag === tag ? colors.tint : colors.mist },
                      ]}
                    >
                      <Text style={[styles.filterChipText, { color: filter.tag === tag ? '#fff' : colors.text }]}>
                        {tag}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>

            <View style={styles.filterActions}>
              <Pressable
                onPress={clearFilters}
                style={[styles.filterActionBtn, { backgroundColor: colors.mist }]}
              >
                <Text style={[styles.filterActionText, { color: colors.text }]}>Clear All</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowFilters(false)}
                style={[styles.filterActionBtn, { backgroundColor: colors.tint }]}
              >
                <Text style={[styles.filterActionText, { color: '#fff' }]}>Apply</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  filterBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#ff3b30',
    color: '#fff',
    fontSize: 10,
    fontWeight: '700' as const,
    width: 16,
    height: 16,
    borderRadius: 8,
    textAlign: 'center',
    lineHeight: 16,
    overflow: 'hidden',
  },
  bulkBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
  },
  bulkAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  bulkText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  bulkCount: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600' as const,
    textAlign: 'center',
  },
  bulkActions: {
    flexDirection: 'row',
    gap: 6,
  },
  bulkBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultCount: {
    fontSize: 12,
    paddingHorizontal: 16,
    paddingBottom: 4,
  },
  list: {
    padding: 16,
    paddingTop: 4,
    gap: 8,
  },
  cardItem: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    gap: 8,
  },
  cardItemHeader: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
  },
  checkboxWrap: {
    paddingTop: 2,
  },
  cardItemContent: {
    flex: 1,
    gap: 4,
  },
  cardFront: {
    fontWeight: '600' as const,
  },
  cardBack: {
    fontSize: 12,
  },
  cardThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
  },
  cardItemFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  stateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  stateDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  stateText: {
    fontSize: 10,
    fontWeight: '600' as const,
    textTransform: 'capitalize',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600' as const,
  },
  tagPreview: {
    fontSize: 10,
    flex: 1,
  },
  cardItemActions: {
    flexDirection: 'row',
    gap: 10,
    marginLeft: 'auto',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
  },
  emptySubtitle: {
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    gap: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700' as const,
  },
  filterGroup: {
    gap: 8,
  },
  filterLabel: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  filterChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  filterTagInput: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  filterActions: {
    flexDirection: 'row',
    gap: 12,
  },
  filterActionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  filterActionText: {
    fontWeight: '700' as const,
    fontSize: 14,
  },
});
