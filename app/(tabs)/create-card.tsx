import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Tag, Save, Edit3, ImageIcon, X } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';

import { useTheme } from '../../contexts/theme-context';
import { useFlashcards } from '../../contexts/flashcard-context';
import { ErrorBoundary } from '../../components/ErrorBoundary';

export default function CreateCardScreen() {
  const { deckId, cardId } = useLocalSearchParams<{ deckId?: string; cardId?: string }>();
  const { decks, cards, createCard, updateCard } = useFlashcards();
  const { colors, fontSize } = useTheme();

  const editingCard = useMemo(() => cardId ? cards.find(c => c.id === cardId) : null, [cardId, cards]);
  const isEditing = !!editingCard;

  const [selectedDeckId, setSelectedDeckId] = useState<string>(editingCard?.deckId || deckId || '');
  const [front, setFront] = useState(editingCard?.front || '');
  const [back, setBack] = useState(editingCard?.back || '');
  const [imageUrl, setImageUrl] = useState(editingCard?.imageUrl || '');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>(editingCard?.tags || []);
  const [showImageInput, setShowImageInput] = useState(!!editingCard?.imageUrl);

  const selectedDeck = useMemo(() =>
    decks.find(d => d.id === selectedDeckId),
    [decks, selectedDeckId]
  );

  const nonDynamicDecks = useMemo(() => decks.filter(d => !d.isDynamic), [decks]);

  const handleAddTag = useCallback(() => {
    const trimmed = tagInput.trim();
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setTagInput('');
    }
  }, [tagInput, tags]);

  const handleRemoveTag = useCallback((tag: string) => {
    setTags(tags.filter(t => t !== tag));
  }, [tags]);

  const handleSave = useCallback(async () => {
    if (!front.trim() || !back.trim()) {
      Alert.alert('Required Fields', 'Please fill in both front and back of the card.');
      return;
    }

    if (!selectedDeckId) {
      Alert.alert('Select Deck', 'Please select a deck for this card.');
      return;
    }

    try {
      if (isEditing && editingCard) {
        await updateCard(editingCard.id, {
          front: front.trim(),
          back: back.trim(),
          tags,
          deckId: selectedDeckId,
          imageUrl: imageUrl.trim() || undefined,
        });
      } else {
        await createCard(selectedDeckId, front.trim(), back.trim(), tags, imageUrl.trim() || undefined);
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      if (!isEditing) {
        setFront('');
        setBack('');
        setTags([]);
        setTagInput('');
        setImageUrl('');
        setShowImageInput(false);
        Alert.alert('Saved', 'Card created successfully. Create another?', [
          { text: 'Done', onPress: () => router.back() },
          { text: 'Add Another' },
        ]);
      } else {
        router.back();
      }
    } catch (error) {
      console.error('save-card-error', error);
      Alert.alert('Error', 'Failed to save card. Please try again.');
    }
  }, [front, back, selectedDeckId, tags, imageUrl, createCard, updateCard, isEditing, editingCard]);

  return (
    <ErrorBoundary>
      <Stack.Screen options={{ title: isEditing ? 'Edit Card' : 'Create Card', headerShown: true }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text, fontSize }]}>Select Deck</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deckScroll}>
            {nonDynamicDecks.map(deck => (
              <Pressable
                key={deck.id}
                onPress={() => setSelectedDeckId(deck.id)}
                testID={`deck-${deck.id}`}
                style={({ pressed }) => [
                  styles.deckChip,
                  { backgroundColor: selectedDeckId === deck.id ? colors.tint : colors.card, borderColor: selectedDeckId === deck.id ? colors.tint : colors.border },
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Text style={[
                  styles.deckChipText,
                  { color: selectedDeckId === deck.id ? '#fff' : colors.text },
                ]}>
                  {deck.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
          {selectedDeck?.description && (
            <Text style={[styles.deckDescription, { color: colors.tabIconDefault }]}>{selectedDeck.description}</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text, fontSize }]}>Front (Question)</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text, fontSize }]}
            value={front}
            onChangeText={setFront}
            placeholder="Enter question or prompt..."
            placeholderTextColor={colors.tabIconDefault}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            testID="front-input"
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text, fontSize }]}>Back (Answer)</Text>
          <TextInput
            style={[styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text, fontSize }]}
            value={back}
            onChangeText={setBack}
            placeholder="Enter answer..."
            placeholderTextColor={colors.tabIconDefault}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            testID="back-input"
          />
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.label, { color: colors.text, fontSize }]}>Image (Optional)</Text>
            <Pressable
              onPress={() => setShowImageInput(!showImageInput)}
              style={[styles.toggleImageBtn, { backgroundColor: showImageInput ? colors.tint : colors.mist }]}
            >
              <ImageIcon color={showImageInput ? '#fff' : colors.tabIconDefault} size={16} />
            </Pressable>
          </View>
          {showImageInput && (
            <View style={styles.imageSection}>
              <TextInput
                style={[styles.imageInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
                value={imageUrl}
                onChangeText={setImageUrl}
                placeholder="Paste image URL (https://...)"
                placeholderTextColor={colors.tabIconDefault}
                autoCapitalize="none"
                keyboardType="url"
                testID="image-url-input"
              />
              {imageUrl.trim() ? (
                <View style={styles.imagePreviewWrap}>
                  <Image
                    source={{ uri: imageUrl.trim() }}
                    style={styles.imagePreview}
                    contentFit="contain"
                  />
                  <Pressable
                    onPress={() => setImageUrl('')}
                    style={[styles.removeImageBtn, { backgroundColor: colors.palette.rose }]}
                  >
                    <X color="#fff" size={14} />
                  </Pressable>
                </View>
              ) : null}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.label, { color: colors.text, fontSize }]}>Tags</Text>
          <View style={styles.tagInputRow}>
            <TextInput
              style={[styles.tagInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.text }]}
              value={tagInput}
              onChangeText={setTagInput}
              placeholder="Add tag..."
              placeholderTextColor={colors.tabIconDefault}
              onSubmitEditing={handleAddTag}
              testID="tag-input"
            />
            <Pressable
              onPress={handleAddTag}
              testID="add-tag-btn"
              style={({ pressed }) => [
                styles.addTagButton,
                { backgroundColor: colors.tint, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Tag color="#fff" size={18} />
            </Pressable>
          </View>
          <View style={styles.tagsContainer}>
            {tags.map(tag => (
              <Pressable
                key={tag}
                onPress={() => handleRemoveTag(tag)}
                testID={`tag-${tag}`}
                style={({ pressed }) => [
                  styles.tagPill,
                  { backgroundColor: colors.mist, opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <Text style={[styles.tagPillText, { color: colors.text }]}>{tag} ×</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <Pressable
          onPress={handleSave}
          testID="save-card"
          style={({ pressed }) => [
            styles.saveButton,
            { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          {isEditing ? <Edit3 color="#fff" size={20} /> : <Save color="#fff" size={20} />}
          <Text style={styles.saveButtonText}>{isEditing ? 'Update Card' : 'Save Card'}</Text>
        </Pressable>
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
    gap: 20,
    paddingBottom: 40,
  },
  section: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    fontWeight: '700' as const,
  },
  deckScroll: {
    flexDirection: 'row',
  },
  deckChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginRight: 8,
  },
  deckChipText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  deckDescription: {
    fontSize: 13,
    marginTop: 4,
  },
  textArea: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    minHeight: 100,
  },
  toggleImageBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageSection: {
    gap: 10,
  },
  imageInput: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  imagePreviewWrap: {
    position: 'relative',
    borderRadius: 14,
    overflow: 'hidden',
  },
  imagePreview: {
    width: '100%',
    height: 200,
    borderRadius: 14,
  },
  removeImageBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagInputRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tagInput: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  addTagButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  tagPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  tagPillText: {
    fontSize: 12,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 16,
    marginTop: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '700' as const,
    fontSize: 16,
  },
});
