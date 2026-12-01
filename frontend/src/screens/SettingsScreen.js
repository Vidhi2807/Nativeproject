import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import { DEFAULT_API_URL } from '../services/api';
import {
  clearHistory,
  DEFAULT_PREFERENCES,
  getPreferences,
  savePreferences,
} from '../services/storage';
import appConfig from '../../app.json';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

export default function SettingsScreen() {
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [apiInput, setApiInput] = useState(DEFAULT_API_URL);
  const [serverStatus, setServerStatus] = useState(null); // null | 'checking' | 'online' | 'offline'

  const appVersion = appConfig?.expo?.version || '1.0.0';

  useEffect(() => {
    async function load() {
      const saved = await getPreferences();
      setPrefs(saved);
      setApiInput(saved.apiUrl || DEFAULT_API_URL);
    }
    load();
  }, []);

  async function updateToggle(key, value) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    await savePreferences({ [key]: value });
  }

  async function handleSaveApiUrl() {
    const cleaned = apiInput.trim().replace(/\/+$/, '');
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      Alert.alert(
        'Invalid Server URL',
        'Please enter a URL starting with http:// or https:// (e.g. http://192.168.1.5:5000).'
      );
      return;
    }

    const updated = await savePreferences({ apiUrl: cleaned });
    if (updated) {
      setPrefs(updated);
      setApiInput(cleaned);
      Alert.alert('Saved', 'Backend server URL updated.');
    }
  }

  async function handleTestConnection() {
    const cleaned = apiInput.trim().replace(/\/+$/, '');
    if (!/^https?:\/\/.+/i.test(cleaned)) {
      Alert.alert('Invalid URL', 'Enter a valid http:// or https:// URL first.');
      return;
    }

    setServerStatus('checking');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);

    try {
      const res = await fetch(`${cleaned}/api/health`, { signal: controller.signal });
      const data = await res.json();
      if (res.ok && data.ok) {
        setServerStatus('online');
      } else {
        setServerStatus('offline');
      }
    } catch {
      setServerStatus('offline');
    } finally {
      clearTimeout(timer);
    }
  }

  function handleResetApiUrl() {
    setApiInput(DEFAULT_API_URL);
    updateToggle('apiUrl', DEFAULT_API_URL);
    setServerStatus(null);
  }

  function handleClearHistoryPress() {
    Alert.alert(
      'Clear All History',
      'Are you sure you want to delete all saved scan results from this device?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await clearHistory();
            Alert.alert('History Cleared', 'All saved scans have been removed.');
          },
        },
      ]
    );
  }

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.header}>
          <Text style={TYPOGRAPHY.title}>Settings</Text>
          <Text style={TYPOGRAPHY.caption}>Preferences, privacy & app details</Text>
        </View>

        {/* Preferences Section */}
        <Text style={styles.sectionLabel}>Preferences</Text>
        <View style={styles.card}>
          <View style={[styles.settingRow, styles.rowDivider]}>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Save Scan History</Text>
              <Text style={styles.rowSubtitle}>
                Automatically store analyzed messages locally on this device
              </Text>
            </View>
            <Switch
              value={prefs.saveHistory}
              onValueChange={(val) => updateToggle('saveHistory', val)}
              trackColor={{ false: COLORS.border, true: COLORS.primaryDark }}
              thumbColor={prefs.saveHistory ? COLORS.primary : COLORS.textMuted}
            />
          </View>

          <View style={[styles.settingRow, styles.rowDivider]}>
            <View style={styles.rowTextGroup}>
              <Text style={styles.rowTitle}>Use Backend API First</Text>
              <Text style={styles.rowSubtitle}>
                Falls back to on-device rules automatically if offline
              </Text>
            </View>
            <Switch
              value={prefs.useBackendApi}
              onValueChange={(val) => updateToggle('useBackendApi', val)}
              trackColor={{ false: COLORS.border, true: COLORS.primaryDark }}
              thumbColor={prefs.useBackendApi ? COLORS.primary : COLORS.textMuted}
            />
          </View>

          <View style={styles.apiBlock}>
            <View style={styles.apiHeaderRow}>
              <Text style={styles.rowTitle}>Backend Server URL</Text>
              {serverStatus === 'online' ? (
                <Text style={[styles.statusBadge, { color: COLORS.safe }]}>Connected</Text>
              ) : serverStatus === 'offline' ? (
                <Text style={[styles.statusBadge, { color: COLORS.warning }]}>
                  Unreachable (Offline mode active)
                </Text>
              ) : serverStatus === 'checking' ? (
                <Text style={[styles.statusBadge, { color: COLORS.primary }]}>Checking...</Text>
              ) : null}
            </View>

            <TextInput
              value={apiInput}
              onChangeText={(val) => {
                setApiInput(val);
                if (serverStatus) setServerStatus(null);
              }}
              placeholder={DEFAULT_API_URL}
              placeholderTextColor={COLORS.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.urlInput}
            />

            <View style={styles.apiActions}>
              <TouchableOpacity style={styles.smallBtnPrimary} onPress={handleSaveApiUrl}>
                <Text style={styles.smallBtnPrimaryText}>Save URL</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.smallBtnSecondary} onPress={handleTestConnection}>
                <Text style={styles.smallBtnSecondaryText}>Test</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.smallBtnSecondary} onPress={handleResetApiUrl}>
                <Text style={styles.smallBtnSecondaryText}>Reset</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Storage Action */}
        <TouchableOpacity style={styles.dangerCard} onPress={handleClearHistoryPress}>
          <View style={styles.dangerLeft}>
            <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
            <Text style={styles.dangerText}>Clear Saved Scan History</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.danger} />
        </TouchableOpacity>

        {/* Privacy Information */}
        <Text style={styles.sectionLabel}>Privacy</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.safe} />
            <View style={styles.infoBody}>
              <Text style={styles.rowTitle}>Device-First Storage</Text>
              <Text style={styles.rowSubtitle}>
                No account, login, or phone number is required. Your scan history stays on your device using AsyncStorage and can be deleted anytime.
              </Text>
            </View>
          </View>
        </View>

        {/* About ScamCheck */}
        <Text style={styles.sectionLabel}>About ScamCheck</Text>
        <View style={styles.card}>
          <View style={[styles.infoRow, styles.rowDivider, { paddingBottom: SPACING.md }]}>
            <Ionicons name="shield-checkmark-outline" size={22} color={COLORS.primary} />
            <View style={styles.infoBody}>
              <Text style={styles.rowTitle}>Preliminary Scam Detection</Text>
              <Text style={styles.rowSubtitle}>
                ScamCheck helps you spot common red flags in suspicious SMS messages, WhatsApp texts, payment requests, and URLs. Rules are educational and cannot guarantee 100% detection.
              </Text>
            </View>
          </View>

          <View style={styles.versionRow}>
            <Text style={styles.versionLabel}>App Version</Text>
            <Text style={styles.versionValue}>v{appVersion} (Expo SDK 58)</Text>
          </View>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: SPACING.xl,
  },
  header: {
    paddingVertical: SPACING.md,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: SPACING.xs + 2,
    marginTop: SPACING.sm,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs + 2,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(34, 53, 97, 0.7)',
    paddingBottom: SPACING.sm + 4,
    marginBottom: SPACING.sm + 2,
  },
  rowTextGroup: {
    flex: 1,
    paddingRight: SPACING.md,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  rowSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  apiBlock: {
    paddingTop: 2,
  },
  apiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs + 2,
  },
  statusBadge: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  urlInput: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.text,
    fontSize: 13,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 10,
    marginBottom: SPACING.sm,
  },
  apiActions: {
    flexDirection: 'row',
    gap: 8,
  },
  smallBtnPrimary: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  smallBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  smallBtnSecondary: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallBtnSecondaryText: {
    color: COLORS.textSecondary,
    fontSize: 12.5,
    fontWeight: '600',
  },
  dangerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  dangerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dangerText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  infoBody: {
    flex: 1,
    marginLeft: SPACING.sm + 2,
  },
  versionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  versionLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  versionValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
