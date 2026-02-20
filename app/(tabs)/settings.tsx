import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Pressable,
  Alert,
  Platform,
  I18nManager,
} from 'react-native';
import { Settings as SettingsIcon, Trash2, Database, Download, Upload, Moon, Sun, Minus, Plus, AlignLeft, AlignRight, LogOut, User } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import * as Clipboard from 'expo-clipboard';

import { useTheme } from '../../contexts/theme-context';
import { useFlashcards } from '../../contexts/flashcard-context';
import { useAuth } from '../../contexts/auth-context';
import { ErrorBoundary } from '../../components/ErrorBoundary';
import { supabase } from '../../lib/supabase';

export default function SettingsScreen() {
  const { settings, saveSettings, cards, decks, exportData, importData, refreshData } = useFlashcards();
  const { colors, fontSize, isDark, toggleDarkMode, updateFontSize } = useTheme();
  const { user, logout } = useAuth();
  const [localSettings, setLocalSettings] = useState(settings);

  const handleToggle = useCallback((key: keyof typeof settings, value: boolean) => {
    const updated = { ...localSettings, [key]: value };
    setLocalSettings(updated);
    saveSettings(updated);
    if (localSettings.vibrationEnabled) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, [localSettings, saveSettings]);

  const handleAlgorithmToggle = useCallback(() => {
    const newAlgo = localSettings.algorithm === 'sm2' ? 'fsrs' as const : 'sm2' as const;
    const updated = { ...localSettings, algorithm: newAlgo };
    setLocalSettings(updated);
    saveSettings(updated);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [localSettings, saveSettings]);

  const handleNewCardsChange = useCallback((delta: number) => {
    const newVal = Math.max(1, Math.min(100, localSettings.newCardsPerDay + delta));
    const updated = { ...localSettings, newCardsPerDay: newVal };
    setLocalSettings(updated);
    saveSettings(updated);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [localSettings, saveSettings]);

  const handleReviewsChange = useCallback((delta: number) => {
    const newVal = Math.max(10, Math.min(500, localSettings.reviewsPerDay + delta));
    const updated = { ...localSettings, reviewsPerDay: newVal };
    setLocalSettings(updated);
    saveSettings(updated);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [localSettings, saveSettings]);

  const handleFontSizeChange = useCallback((delta: number) => {
    updateFontSize(fontSize + delta);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [fontSize, updateFontSize]);

  const handleRTLToggle = useCallback((value: boolean) => {
    const updated = { ...localSettings, rtlEnabled: value };
    setLocalSettings(updated);
    saveSettings(updated);
    try {
      I18nManager.forceRTL(value);
      I18nManager.allowRTL(value);
    } catch (e) {
      console.log('rtl-toggle-error', e);
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    Alert.alert(
      'RTL Layout',
      value
        ? 'RTL layout enabled. Restart the app for full effect.'
        : 'RTL layout disabled. Restart the app for full effect.'
    );
  }, [localSettings, saveSettings]);

  const handleExport = useCallback(async () => {
    try {
      const data = await exportData();
      if (Platform.OS === 'web') {
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `prema-backup-${Date.now()}.json`;
        a.click();
        URL.revokeObjectURL(url);
        Alert.alert('Success', 'Backup downloaded.');
      } else {
        await Clipboard.setStringAsync(data);
        Alert.alert('Backup Copied', 'Your backup data has been copied to clipboard. Paste it somewhere safe.');
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      console.error('export-error', error);
      Alert.alert('Error', 'Failed to export data.');
    }
  }, [exportData]);

  const handleImport = useCallback(async () => {
    try {
      const clipboardContent = await Clipboard.getStringAsync();
      if (!clipboardContent || !clipboardContent.trim().startsWith('{')) {
        Alert.alert('Invalid Data', 'No valid backup data found in clipboard. Copy your backup JSON first.');
        return;
      }

      Alert.alert(
        'Import Data',
        'This will replace all current data with the backup. Continue?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Import',
            onPress: async () => {
              const success = await importData(clipboardContent);
              if (success) {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
                Alert.alert('Success', 'Data imported successfully.');
              } else {
                Alert.alert('Error', 'Invalid backup format.');
              }
            },
          },
        ]
      );
    } catch (error) {
      console.error('import-error', error);
      Alert.alert('Error', 'Failed to read clipboard.');
    }
  }, [importData]);

  const handleClearData = useCallback(() => {
    if (!user) return;
    Alert.alert(
      'Clear All Data',
      'This will delete all your cards, decks, and progress from the server. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await supabase.from('cards').delete().eq('user_id', user.id);
              await supabase.from('decks').delete().eq('user_id', user.id);
              await supabase.from('study_sessions').delete().eq('user_id', user.id);
              await refreshData();
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              Alert.alert('Success', 'All data has been cleared.');
            } catch (error) {
              console.error('clear-data-error', error);
              Alert.alert('Error', 'Failed to clear data.');
            }
          },
        },
      ]
    );
  }, [user, refreshData]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  }, [logout]);

  return (
    <ErrorBoundary>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <View style={[styles.heroIcon, { backgroundColor: colors.mist }]}>
            <User color={colors.tint} size={28} />
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>{user?.username ?? 'User'}</Text>
          <Text style={[styles.heroSubtitle, { color: colors.tabIconDefault }]}>{user?.email ?? ''}</Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Study Settings</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>New Cards Per Day</Text>
              </View>
              <View style={styles.stepper}>
                <Pressable onPress={() => handleNewCardsChange(-5)} style={[styles.stepperBtn, { backgroundColor: colors.mist }]}>
                  <Minus color={colors.text} size={16} />
                </Pressable>
                <Text style={[styles.stepperValue, { color: colors.tint }]}>{localSettings.newCardsPerDay}</Text>
                <Pressable onPress={() => handleNewCardsChange(5)} style={[styles.stepperBtn, { backgroundColor: colors.mist }]}>
                  <Plus color={colors.text} size={16} />
                </Pressable>
              </View>
            </View>
            <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>Reviews Per Day</Text>
              </View>
              <View style={styles.stepper}>
                <Pressable onPress={() => handleReviewsChange(-10)} style={[styles.stepperBtn, { backgroundColor: colors.mist }]}>
                  <Minus color={colors.text} size={16} />
                </Pressable>
                <Text style={[styles.stepperValue, { color: colors.tint }]}>{localSettings.reviewsPerDay}</Text>
                <Pressable onPress={() => handleReviewsChange(10)} style={[styles.stepperBtn, { backgroundColor: colors.mist }]}>
                  <Plus color={colors.text} size={16} />
                </Pressable>
              </View>
            </View>
            <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>Algorithm</Text>
                <Text style={[styles.settingSubtext, { color: colors.tabIconDefault }]}>
                  {localSettings.algorithm === 'sm2' ? 'SuperMemo 2 (classic)' : 'FSRS (adaptive)'}
                </Text>
              </View>
              <Pressable
                onPress={handleAlgorithmToggle}
                style={[styles.algoPill, { backgroundColor: colors.tint }]}
              >
                <Text style={styles.algoPillText}>{localSettings.algorithm.toUpperCase()}</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>Dark Mode</Text>
                <Text style={[styles.settingSubtext, { color: colors.tabIconDefault }]}>
                  {isDark ? 'Dark theme active' : 'Light theme active'}
                </Text>
              </View>
              <View style={styles.themeToggle}>
                {isDark ? <Moon color={colors.tint} size={18} /> : <Sun color={colors.palette.gold} size={18} />}
                <Switch
                  value={isDark}
                  onValueChange={toggleDarkMode}
                  trackColor={{ false: colors.border, true: colors.tint }}
                />
              </View>
            </View>
            <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>Font Size</Text>
                <Text style={[styles.settingSubtext, { color: colors.tabIconDefault }]}>Current: {fontSize}px</Text>
              </View>
              <View style={styles.stepper}>
                <Pressable onPress={() => handleFontSizeChange(-1)} style={[styles.stepperBtn, { backgroundColor: colors.mist }]}>
                  <Text style={[styles.stepperBtnText, { color: colors.text }]}>A-</Text>
                </Pressable>
                <Text style={[styles.stepperValue, { color: colors.tint }]}>{fontSize}</Text>
                <Pressable onPress={() => handleFontSizeChange(1)} style={[styles.stepperBtn, { backgroundColor: colors.mist }]}>
                  <Text style={[styles.stepperBtnText, { color: colors.text, fontSize: 16 }]}>A+</Text>
                </Pressable>
              </View>
            </View>
            <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>RTL Layout</Text>
                <Text style={[styles.settingSubtext, { color: colors.tabIconDefault }]}>
                  {localSettings.rtlEnabled ? 'Right-to-left enabled' : 'Left-to-right (default)'}
                </Text>
              </View>
              <View style={styles.themeToggle}>
                {localSettings.rtlEnabled ? <AlignRight color={colors.tint} size={18} /> : <AlignLeft color={colors.tabIconDefault} size={18} />}
                <Switch
                  value={localSettings.rtlEnabled ?? false}
                  onValueChange={handleRTLToggle}
                  trackColor={{ false: colors.border, true: colors.tint }}
                />
              </View>
            </View>
            <View style={[styles.settingRow, { borderBottomColor: colors.border }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>Show Answer Timer</Text>
              </View>
              <Switch
                value={localSettings.showAnswerTimer}
                onValueChange={(value) => handleToggle('showAnswerTimer', value)}
                trackColor={{ false: colors.border, true: colors.tint }}
              />
            </View>
            <View style={[styles.settingRow, { borderBottomWidth: 0 }]}>
              <View style={styles.settingLabel}>
                <Text style={[styles.settingText, { color: colors.text }]}>Vibration</Text>
              </View>
              <Switch
                value={localSettings.vibrationEnabled}
                onValueChange={(value) => handleToggle('vibrationEnabled', value)}
                trackColor={{ false: colors.border, true: colors.tint }}
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Backup & Restore</Text>
          <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.backupInfo}>
              <Database color={colors.tint} size={20} />
              <Text style={[styles.backupText, { color: colors.text }]}>
                {cards.length} cards · {decks.length} decks
              </Text>
            </View>
            <View style={styles.backupActions}>
              <Pressable
                onPress={handleExport}
                testID="export-data"
                style={({ pressed }) => [
                  styles.backupBtn,
                  { backgroundColor: colors.tint, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Download color="#fff" size={18} />
                <Text style={styles.backupBtnText}>Export Backup</Text>
              </Pressable>
              <Pressable
                onPress={handleImport}
                testID="import-data"
                style={({ pressed }) => [
                  styles.backupBtn,
                  { backgroundColor: colors.mist, opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Upload color={colors.tint} size={18} />
                <Text style={[styles.backupBtnTextDark, { color: colors.text }]}>Import Backup</Text>
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Pressable
            onPress={handleClearData}
            testID="clear-data"
            style={({ pressed }) => [
              styles.dangerButton,
              { backgroundColor: colors.palette.rose, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <Trash2 color="#fff" size={18} />
            <Text style={styles.dangerButtonText}>Clear All Data</Text>
          </Pressable>
        </View>

        <View style={styles.section}>
          <Pressable
            onPress={handleLogout}
            testID="logout"
            style={({ pressed }) => [
              styles.logoutButton,
              { backgroundColor: colors.card, borderColor: colors.border, opacity: pressed ? 0.85 : 1 },
            ]}
          >
            <LogOut color={colors.palette.rose} size={18} />
            <Text style={[styles.logoutButtonText, { color: colors.palette.rose }]}>Sign Out</Text>
          </Pressable>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.text }]}>PreMa Flashcards</Text>
          <Text style={[styles.footerSubtext, { color: colors.tabIconDefault }]}>Dalsi Academy · v1.0.0</Text>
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
  heroSubtitle: {
    fontSize: 15,
  },
  section: {
    marginTop: 24,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700' as const,
  },
  settingsCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  settingLabel: {
    flex: 1,
    gap: 4,
  },
  settingText: {
    fontSize: 15,
    fontWeight: '600' as const,
  },
  settingSubtext: {
    fontSize: 12,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepperBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperBtnText: {
    fontSize: 13,
    fontWeight: '700' as const,
  },
  stepperValue: {
    fontSize: 16,
    fontWeight: '700' as const,
    minWidth: 30,
    textAlign: 'center',
  },
  algoPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  algoPillText: {
    color: '#fff',
    fontWeight: '700' as const,
    fontSize: 13,
  },
  themeToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backupInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
  },
  backupText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },
  backupActions: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  backupBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backupBtnText: {
    color: '#fff',
    fontWeight: '700' as const,
    fontSize: 13,
  },
  backupBtnTextDark: {
    fontWeight: '700' as const,
    fontSize: 13,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  dangerButtonText: {
    color: '#fff',
    fontWeight: '700' as const,
    fontSize: 14,
  },
  footer: {
    alignItems: 'center',
    marginTop: 40,
    gap: 4,
  },
  footerText: {
    fontSize: 16,
    fontWeight: '700' as const,
  },
  footerSubtext: {
    fontSize: 13,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  logoutButtonText: {
    fontWeight: '700' as const,
    fontSize: 14,
  },
});
