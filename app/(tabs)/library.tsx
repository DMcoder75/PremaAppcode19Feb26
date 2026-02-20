import React, { memo, useCallback, useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  ScrollView,
} from "react-native";
import {
  ChevronRight,
  Edit3,
  Filter,
  FolderPlus,
  Search,
  Trash2,
  X,
  Zap,
  List,
  Layers,
} from "lucide-react-native";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";

import { useTheme } from "../../contexts/theme-context";
import { ErrorBoundary } from "../../components/ErrorBoundary";
import { useFlashcards } from "../../contexts/flashcard-context";
import CardBrowser from "../../components/CardBrowser";
import { DynamicDeckRule } from "../../types/flashcard";

type ViewMode = 'decks' | 'cards';

export default function LibraryScreen() {
  const { decks, cards, getCardsByDeck, createDeck, createDynamicDeck, renameDeck, deleteDeck, getSubDecks, allTags } = useFlashcards();
  const { colors, fontSize } = useTheme();
  const [search, setSearch] = useState<string>("");
  const [viewMode, setViewMode] = useState<ViewMode>('decks');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [showDynamicModal, setShowDynamicModal] = useState(false);
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckDesc, setNewDeckDesc] = useState("");
  const [newDeckParent, setNewDeckParent] = useState<string | undefined>();
  const [renameDeckId, setRenameDeckId] = useState<string>("");
  const [renameValue, setRenameValue] = useState("");
  const [expandedDecks, setExpandedDecks] = useState<Set<string>>(new Set());
  const [selectedBrowseDeck, setSelectedBrowseDeck] = useState<string | undefined>();

  const [dynName, setDynName] = useState('');
  const [dynDesc, setDynDesc] = useState('');
  const [dynRules, setDynRules] = useState<DynamicDeckRule[]>([]);
  const [dynRuleType, setDynRuleType] = useState<DynamicDeckRule['type']>('tag');
  const [dynRuleValue, setDynRuleValue] = useState('');

  const rootDecks = useMemo(() => decks.filter(d => !d.parentId), [decks]);

  const deckStats = useMemo(() => {
    const map = new Map<string, { cardCount: number; newCount: number; matureCount: number; dueCount: number }>();
    decks.forEach(deck => {
      const deckCards = getCardsByDeck(deck.id);
      map.set(deck.id, {
        cardCount: deckCards.length,
        newCount: deckCards.filter(c => c.state === 'new').length,
        matureCount: deckCards.filter(c => c.interval >= 21).length,
        dueCount: deckCards.filter(c => c.dueDate <= Date.now() && !c.suspended).length,
      });
    });
    return map;
  }, [decks, getCardsByDeck, cards]);

  const filteredDecks = useMemo(() => {
    if (!search.trim()) return rootDecks;
    const lowered = search.toLowerCase();
    return decks.filter(d => d.name.toLowerCase().includes(lowered));
  }, [search, rootDecks, decks]);

  const totalStats = useMemo(() => {
    const totalCards = cards.length;
    const matureCards = cards.filter(c => c.interval >= 21).length;
    const maturePercent = totalCards > 0 ? Math.round((matureCards / totalCards) * 100) : 0;
    const dueCards = cards.filter(c => c.dueDate <= Date.now() && !c.suspended).length;
    return { totalCards, maturePercent, dueCards };
  }, [cards]);

  const handleCreateDeck = useCallback(async () => {
    if (!newDeckName.trim()) {
      Alert.alert('Error', 'Please enter a deck name.');
      return;
    }
    try {
      await createDeck(newDeckName.trim(), newDeckDesc.trim() || undefined, newDeckParent);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowCreateModal(false);
      setNewDeckName("");
      setNewDeckDesc("");
      setNewDeckParent(undefined);
    } catch (error) {
      console.error('create-deck-error', error);
      Alert.alert('Error', 'Failed to create deck.');
    }
  }, [newDeckName, newDeckDesc, newDeckParent, createDeck]);

  const handleCreateDynamicDeck = useCallback(async () => {
    if (!dynName.trim()) {
      Alert.alert('Error', 'Please enter a deck name.');
      return;
    }
    if (dynRules.length === 0) {
      Alert.alert('Error', 'Add at least one filter rule.');
      return;
    }
    try {
      await createDynamicDeck(dynName.trim(), dynRules, dynDesc.trim() || undefined);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowDynamicModal(false);
      setDynName('');
      setDynDesc('');
      setDynRules([]);
    } catch (error) {
      console.error('create-dynamic-deck-error', error);
      Alert.alert('Error', 'Failed to create dynamic deck.');
    }
  }, [dynName, dynDesc, dynRules, createDynamicDeck]);

  const handleAddDynRule = useCallback(() => {
    if (!dynRuleValue.trim()) return;
    setDynRules(prev => [...prev, { type: dynRuleType, value: dynRuleValue.trim() }]);
    setDynRuleValue('');
  }, [dynRuleType, dynRuleValue]);

  const handleRemoveDynRule = useCallback((index: number) => {
    setDynRules(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleRenameDeck = useCallback(async () => {
    if (!renameValue.trim()) return;
    try {
      await renameDeck(renameDeckId, renameValue.trim());
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setShowRenameModal(false);
      setRenameDeckId("");
      setRenameValue("");
    } catch (error) {
      console.error('rename-deck-error', error);
    }
  }, [renameDeckId, renameValue, renameDeck]);

  const handleDeleteDeck = useCallback((deckId: string, deckName: string) => {
    Alert.alert(
      'Delete Deck',
      `Delete "${deckName}" and all its cards? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteDeck(deckId);
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  }, [deleteDeck]);

  const openRenameModal = useCallback((deckId: string, currentName: string) => {
    setRenameDeckId(deckId);
    setRenameValue(currentName);
    setShowRenameModal(true);
  }, []);

  const openCreateSubdeck = useCallback((parentId: string) => {
    setNewDeckParent(parentId);
    setShowCreateModal(true);
  }, []);

  const toggleExpand = useCallback((deckId: string) => {
    setExpandedDecks(prev => {
      const next = new Set(prev);
      if (next.has(deckId)) next.delete(deckId);
      else next.add(deckId);
      return next;
    });
  }, []);

  const handleBrowseDeck = useCallback((deckId: string) => {
    setSelectedBrowseDeck(deckId);
    setViewMode('cards');
  }, []);

  const renderDeckItem = useCallback((deckId: string, depth: number = 0) => {
    const deck = decks.find(d => d.id === deckId);
    if (!deck) return null;
    const stat = deckStats.get(deck.id);
    const children = getSubDecks(deck.id);
    const isExpanded = expandedDecks.has(deck.id);

    return (
      <View key={deck.id}>
        <View
          style={[
            styles.deckCard,
            { backgroundColor: colors.card, borderColor: colors.border, marginLeft: depth * 16 },
          ]}
          testID={`library-deck-${deck.id}`}
        >
          <View style={styles.deckHeader}>
            <Pressable
              style={styles.deckTitleWrap}
              onPress={() => children.length > 0 ? toggleExpand(deck.id) : null}
            >
              {children.length > 0 && (
                <ChevronRight
                  color={colors.tabIconDefault}
                  size={16}
                  style={{ transform: [{ rotate: isExpanded ? '90deg' : '0deg' }] }}
                />
              )}
              <View style={{ flex: 1 }}>
                <View style={styles.deckTitleRow}>
                  <Text style={[styles.deckTitle, { color: colors.text, fontSize }]}>{deck.name}</Text>
                  {deck.isDynamic && (
                    <View style={[styles.dynamicBadge, { backgroundColor: colors.palette.gold + '20' }]}>
                      <Zap color={colors.palette.gold} size={10} />
                      <Text style={[styles.dynamicBadgeText, { color: colors.palette.gold }]}>Dynamic</Text>
                    </View>
                  )}
                </View>
                {deck.description ? (
                  <Text style={[styles.deckDesc, { color: colors.tabIconDefault }]}>{deck.description}</Text>
                ) : null}
              </View>
            </Pressable>
            <View style={[styles.dueBadge, { backgroundColor: stat && stat.dueCount > 0 ? colors.palette.accent : colors.mist }]}>
              <Text style={[styles.dueBadgeText, { color: stat && stat.dueCount > 0 ? '#fff' : colors.text }]}>
                {stat?.dueCount ?? 0}
              </Text>
            </View>
          </View>

          <View style={styles.deckMetaRow}>
            <Text style={[styles.deckMeta, { color: colors.tabIconDefault }]}>{stat?.cardCount ?? 0} cards</Text>
            <Text style={[styles.deckMeta, { color: colors.tabIconDefault }]}>{stat?.newCount ?? 0} new</Text>
            <Text style={[styles.deckMeta, { color: colors.tabIconDefault }]}>{stat?.matureCount ?? 0} mature</Text>
          </View>

          {deck.isDynamic && deck.dynamicRules && deck.dynamicRules.length > 0 && (
            <View style={styles.rulesRow}>
              {deck.dynamicRules.map((rule, i) => (
                <View key={i} style={[styles.ruleChip, { backgroundColor: colors.mist }]}>
                  <Text style={[styles.ruleChipText, { color: colors.tint }]}>{rule.type}: {rule.value}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.deckActions}>
            <Pressable
              onPress={() => router.push({ pathname: '/review', params: { deckId: deck.id } } as any)}
              style={({ pressed }) => [styles.deckActionBtn, { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 }]}
            >
              <Text style={styles.deckActionBtnText}>Study</Text>
            </Pressable>
            <Pressable
              onPress={() => handleBrowseDeck(deck.id)}
              style={({ pressed }) => [styles.deckActionBtn, { backgroundColor: colors.palette.mint, opacity: pressed ? 0.85 : 1 }]}
            >
              <Text style={styles.deckActionBtnText}>Browse</Text>
            </Pressable>
            {!deck.isDynamic && (
              <Pressable
                onPress={() => router.push({ pathname: '/create-card', params: { deckId: deck.id } } as any)}
                style={({ pressed }) => [styles.deckActionBtn, { backgroundColor: colors.mist, opacity: pressed ? 0.85 : 1 }]}
              >
                <Text style={[styles.deckActionBtnTextDark, { color: colors.text }]}>Add Card</Text>
              </Pressable>
            )}
            {!deck.isDynamic && (
              <Pressable
                onPress={() => openCreateSubdeck(deck.id)}
                style={({ pressed }) => [styles.deckIconBtn, { backgroundColor: colors.mist, opacity: pressed ? 0.85 : 1 }]}
              >
                <FolderPlus color={colors.tint} size={16} />
              </Pressable>
            )}
            <Pressable
              onPress={() => openRenameModal(deck.id, deck.name)}
              style={({ pressed }) => [styles.deckIconBtn, { backgroundColor: colors.mist, opacity: pressed ? 0.85 : 1 }]}
            >
              <Edit3 color={colors.tint} size={16} />
            </Pressable>
            <Pressable
              onPress={() => handleDeleteDeck(deck.id, deck.name)}
              style={({ pressed }) => [styles.deckIconBtn, { backgroundColor: colors.mist, opacity: pressed ? 0.85 : 1 }]}
            >
              <Trash2 color={colors.palette.rose} size={16} />
            </Pressable>
          </View>
        </View>
        {isExpanded && children.map(child => renderDeckItem(child.id, depth + 1))}
      </View>
    );
  }, [decks, deckStats, getSubDecks, expandedDecks, colors, fontSize, toggleExpand, openRenameModal, handleDeleteDeck, openCreateSubdeck, handleBrowseDeck]);

  return (
    <ErrorBoundary>
      <View style={[styles.container, { backgroundColor: colors.background }]} testID="library-root">
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Deck Library</Text>
            <Text style={[styles.subtitle, { color: colors.tabIconDefault }]}>
              {totalStats.totalCards} cards · {totalStats.dueCards} due · {totalStats.maturePercent}% mature
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => { setNewDeckParent(undefined); setShowCreateModal(true); }}
              testID="create-deck"
              style={({ pressed }) => [
                styles.createButton,
                { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <FolderPlus color="#fff" size={16} />
            </Pressable>
            <Pressable
              onPress={() => setShowDynamicModal(true)}
              style={({ pressed }) => [
                styles.createButton,
                { backgroundColor: colors.palette.gold, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Zap color="#fff" size={16} />
            </Pressable>
          </View>
        </View>

        <View style={styles.viewToggle}>
          <Pressable
            onPress={() => { setViewMode('decks'); setSelectedBrowseDeck(undefined); }}
            style={[styles.viewToggleBtn, { backgroundColor: viewMode === 'decks' ? colors.tint : colors.mist }]}
          >
            <Layers color={viewMode === 'decks' ? '#fff' : colors.text} size={14} />
            <Text style={[styles.viewToggleText, { color: viewMode === 'decks' ? '#fff' : colors.text }]}>Decks</Text>
          </Pressable>
          <Pressable
            onPress={() => { setViewMode('cards'); setSelectedBrowseDeck(undefined); }}
            style={[styles.viewToggleBtn, { backgroundColor: viewMode === 'cards' ? colors.tint : colors.mist }]}
          >
            <List color={viewMode === 'cards' ? '#fff' : colors.text} size={14} />
            <Text style={[styles.viewToggleText, { color: viewMode === 'cards' ? '#fff' : colors.text }]}>Browse Cards</Text>
          </Pressable>
        </View>

        {viewMode === 'decks' ? (
          <>
            <View style={styles.searchRow}>
              <View style={[styles.searchInputWrap, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Search color={colors.tabIconDefault} size={18} />
                <TextInput
                  placeholder="Search decks..."
                  placeholderTextColor={colors.tabIconDefault}
                  style={[styles.searchInput, { color: colors.text }]}
                  value={search}
                  onChangeText={setSearch}
                  testID="library-search"
                />
              </View>
            </View>

            <FlatList
              data={filteredDecks}
              keyExtractor={(item) => item.id}
              contentContainerStyle={styles.deckList}
              renderItem={({ item }) => renderDeckItem(item.id, 0)}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>No decks found</Text>
                  <Text style={[styles.emptySubtitle, { color: colors.tabIconDefault }]}>Create a new deck to get started</Text>
                </View>
              }
            />
          </>
        ) : (
          <CardBrowser deckId={selectedBrowseDeck} />
        )}

        <Modal visible={showCreateModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>
                  {newDeckParent ? 'Create Subdeck' : 'Create Deck'}
                </Text>
                <Pressable onPress={() => setShowCreateModal(false)}>
                  <X color={colors.tabIconDefault} size={24} />
                </Pressable>
              </View>
              {newDeckParent && (
                <Text style={[styles.modalSubtitle, { color: colors.tabIconDefault }]}>
                  Parent: {decks.find(d => d.id === newDeckParent)?.name}
                </Text>
              )}
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                placeholder="Deck name"
                placeholderTextColor={colors.tabIconDefault}
                value={newDeckName}
                onChangeText={setNewDeckName}
                autoFocus
              />
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                placeholder="Description (optional)"
                placeholderTextColor={colors.tabIconDefault}
                value={newDeckDesc}
                onChangeText={setNewDeckDesc}
              />
              <Pressable
                onPress={handleCreateDeck}
                style={({ pressed }) => [
                  styles.modalButton,
                  { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={styles.modalButtonText}>Create</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        <Modal visible={showRenameModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>Rename Deck</Text>
                <Pressable onPress={() => setShowRenameModal(false)}>
                  <X color={colors.tabIconDefault} size={24} />
                </Pressable>
              </View>
              <TextInput
                style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                placeholder="New name"
                placeholderTextColor={colors.tabIconDefault}
                value={renameValue}
                onChangeText={setRenameValue}
                autoFocus
              />
              <Pressable
                onPress={handleRenameDeck}
                style={({ pressed }) => [
                  styles.modalButton,
                  { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Text style={styles.modalButtonText}>Rename</Text>
              </Pressable>
            </View>
          </View>
        </Modal>

        <Modal visible={showDynamicModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <ScrollView>
              <View style={[styles.modalContent, { backgroundColor: colors.card }]}>
                <View style={styles.modalHeader}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>Create Dynamic Deck</Text>
                  <Pressable onPress={() => setShowDynamicModal(false)}>
                    <X color={colors.tabIconDefault} size={24} />
                  </Pressable>
                </View>
                <Text style={[styles.modalSubtitle, { color: colors.tabIconDefault }]}>
                  Dynamic decks auto-populate cards based on filter rules
                </Text>
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                  placeholder="Deck name"
                  placeholderTextColor={colors.tabIconDefault}
                  value={dynName}
                  onChangeText={setDynName}
                />
                <TextInput
                  style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                  placeholder="Description (optional)"
                  placeholderTextColor={colors.tabIconDefault}
                  value={dynDesc}
                  onChangeText={setDynDesc}
                />

                <Text style={[styles.rulesTitle, { color: colors.text }]}>Filter Rules</Text>
                {dynRules.map((rule, i) => (
                  <View key={i} style={[styles.ruleRow, { backgroundColor: colors.mist }]}>
                    <Text style={[styles.ruleRowText, { color: colors.text }]}>{rule.type}: {rule.value}</Text>
                    <Pressable onPress={() => handleRemoveDynRule(i)}>
                      <X color={colors.palette.rose} size={16} />
                    </Pressable>
                  </View>
                ))}

                <View style={styles.addRuleSection}>
                  <View style={styles.ruleTypeRow}>
                    {(['tag', 'state', 'due', 'lapse', 'flagged'] as const).map(t => (
                      <Pressable
                        key={t}
                        onPress={() => {
                          setDynRuleType(t);
                          setDynRuleValue('');
                        }}
                        style={[styles.ruleTypeChip, { backgroundColor: dynRuleType === t ? colors.tint : colors.mist }]}
                      >
                        <Text style={[styles.ruleTypeText, { color: dynRuleType === t ? '#fff' : colors.text }]}>
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  {dynRuleType === 'state' ? (
                    <View style={styles.ruleTypeRow}>
                      {(['new', 'learning', 'review', 'relearning'] as const).map(s => (
                        <Pressable
                          key={s}
                          onPress={() => setDynRuleValue(s)}
                          style={[styles.ruleTypeChip, { backgroundColor: dynRuleValue === s ? colors.palette.accent : colors.mist }]}
                        >
                          <Text style={[styles.ruleTypeText, { color: dynRuleValue === s ? '#fff' : colors.text }]}>{s}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : dynRuleType === 'due' ? (
                    <View style={styles.ruleTypeRow}>
                      {(['today', 'overdue'] as const).map(d => (
                        <Pressable
                          key={d}
                          onPress={() => setDynRuleValue(d)}
                          style={[styles.ruleTypeChip, { backgroundColor: dynRuleValue === d ? colors.palette.accent : colors.mist }]}
                        >
                          <Text style={[styles.ruleTypeText, { color: dynRuleValue === d ? '#fff' : colors.text }]}>{d}</Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : dynRuleType === 'flagged' ? (
                    <View style={styles.ruleTypeRow}>
                      {(['true', 'false'] as const).map(f => (
                        <Pressable
                          key={f}
                          onPress={() => setDynRuleValue(f)}
                          style={[styles.ruleTypeChip, { backgroundColor: dynRuleValue === f ? colors.palette.accent : colors.mist }]}
                        >
                          <Text style={[styles.ruleTypeText, { color: dynRuleValue === f ? '#fff' : colors.text }]}>
                            {f === 'true' ? 'Flagged' : 'Not Flagged'}
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  ) : (
                    <TextInput
                      style={[styles.modalInput, { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text }]}
                      placeholder={dynRuleType === 'tag' ? 'Enter tag name' : dynRuleType === 'lapse' ? 'Min lapse count (e.g. 3)' : 'Enter value'}
                      placeholderTextColor={colors.tabIconDefault}
                      value={dynRuleValue}
                      onChangeText={setDynRuleValue}
                    />
                  )}

                  <Pressable
                    onPress={handleAddDynRule}
                    style={({ pressed }) => [
                      styles.addRuleBtn,
                      { backgroundColor: colors.mist, opacity: pressed ? 0.85 : 1 },
                    ]}
                  >
                    <Text style={[styles.addRuleBtnText, { color: colors.tint }]}>+ Add Rule</Text>
                  </Pressable>
                </View>

                <Pressable
                  onPress={handleCreateDynamicDeck}
                  style={({ pressed }) => [
                    styles.modalButton,
                    { backgroundColor: colors.palette.gold, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Text style={styles.modalButtonText}>Create Dynamic Deck</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </Modal>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: "700" as const,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
  },
  createButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewToggle: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 20,
  },
  viewToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  viewToggleText: {
    fontSize: 13,
    fontWeight: '600' as const,
  },
  searchRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  deckList: {
    gap: 12,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  deckCard: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    gap: 10,
  },
  deckHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  deckTitleWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  deckTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deckTitle: {
    fontWeight: "700" as const,
  },
  deckDesc: {
    fontSize: 12,
    marginTop: 2,
  },
  dynamicBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dynamicBadgeText: {
    fontSize: 10,
    fontWeight: '700' as const,
  },
  dueBadge: {
    minWidth: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  dueBadgeText: {
    fontSize: 12,
    fontWeight: "700" as const,
  },
  deckMetaRow: {
    flexDirection: "row",
    gap: 16,
  },
  deckMeta: {
    fontSize: 12,
  },
  rulesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  ruleChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  ruleChipText: {
    fontSize: 10,
    fontWeight: '600' as const,
  },
  deckActions: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  deckActionBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  deckActionBtnText: {
    color: "#fff",
    fontSize: 13,
    fontWeight: "600" as const,
  },
  deckActionBtnTextDark: {
    fontSize: 13,
    fontWeight: "600" as const,
  },
  deckIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 6,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700" as const,
  },
  emptySubtitle: {
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    padding: 24,
  },
  modalContent: {
    borderRadius: 24,
    padding: 24,
    gap: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700" as const,
  },
  modalSubtitle: {
    fontSize: 13,
  },
  modalInput: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  modalButton: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: "center",
  },
  modalButtonText: {
    color: "#fff",
    fontWeight: "700" as const,
    fontSize: 16,
  },
  rulesTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  ruleRowText: {
    fontSize: 13,
    fontWeight: '500' as const,
  },
  addRuleSection: {
    gap: 10,
  },
  ruleTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  ruleTypeChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  ruleTypeText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  addRuleBtn: {
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  addRuleBtnText: {
    fontWeight: '700' as const,
    fontSize: 13,
  },
});
