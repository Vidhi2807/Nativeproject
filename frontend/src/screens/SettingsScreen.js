import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import { LanguageChipGrid } from '../components/LanguageSelector';
import { DEFAULT_API_URL } from '../services/api';
import {
  clearHistory,
  DEFAULT_PREFERENCES,
  getPreferences,
  savePreferences,
} from '../services/storage';
import { useApp } from '../context/AppContext';
import appConfig from '../../app.json';
import { RADIUS, SPACING } from '../constants/theme';

function SettingSwitchRow({ title, subtitle, value, onValueChange, disabled = false, divider = true }) {
  const { colors } = useApp();

  return (
    <View
      style={[
        styles.settingRow,
        divider && styles.rowDivider,
        divider && { borderBottomColor: colors.border },
      ]}
    >
      <View style={styles.rowTextGroup}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
      </View>
      <Switch
        value={value}
        disabled={disabled}
        onValueChange={onValueChange}
        trackColor={{ false: colors.border, true: colors.primaryDark }}
        thumbColor={value ? colors.primary : colors.textMuted}
      />
    </View>
  );
}

export default function SettingsScreen({ navigation }) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [apiInput, setApiInput] = useState(DEFAULT_API_URL);
  const [serverStatus, setServerStatus] = useState(null); // null | 'checking' | 'online' | 'offline'
  const {
    themeMode,
    toggleTheme,
    t,
    colors,
    updatePrefs,
    refreshDashboardData,
  } = useApp();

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
    if (updatePrefs) {
      await updatePrefs({ [key]: value });
    } else {
      await savePreferences({ [key]: value });
    }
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

    const updated = updatePrefs
      ? await updatePrefs({ apiUrl: cleaned })
      : await savePreferences({ apiUrl: cleaned });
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
      setServerStatus(res.ok && data.ok ? 'online' : 'offline');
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
            refreshDashboardData();
            Alert.alert('History Cleared', 'All saved scans have been removed.');
          },
        },
      ]
    );
  }

  return (
    <MainLayout title={t('settings.title')} subtitle={t('settings.subtitle')} scrollable>
      {/* Preferences Section */}
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
        {t('settings.preferences')}
      </Text>
      <SectionCard>
        <View style={[styles.rowDivider, { borderBottomColor: colors.border }]}>
          <Text style={[styles.rowTitle, { color: colors.text }]}>
            {t('settings.languageLabel')}
          </Text>
          <Text style={[styles.rowSubtitle, { color: colors.textSecondary, marginBottom: 10 }]}>
            {t('settings.languageSub')}
          </Text>
          <LanguageChipGrid />
        </View>

        <SettingSwitchRow
          title={t('settings.lightTheme')}
          subtitle={t('settings.lightThemeSub')}
          value={themeMode === 'light'}
          onValueChange={toggleTheme}
        />

        <SettingSwitchRow
          title={t('settings.saveHistory')}
          subtitle={t('settings.saveHistorySub')}
          value={prefs.saveHistory}
          onValueChange={(val) => updateToggle('saveHistory', val)}
        />

        <SettingSwitchRow
          title={t('settings.useBackend')}
          subtitle={t('settings.useBackendSub')}
          value={prefs.useBackendApi}
          onValueChange={(val) => updateToggle('useBackendApi', val)}
        />

        <View style={styles.apiBlock}>
          <View style={styles.apiHeaderRow}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {t('settings.serverUrl')}
            </Text>
            {serverStatus === 'online' ? (
              <Text style={[styles.statusBadge, { color: colors.safe }]}>Connected</Text>
            ) : serverStatus === 'offline' ? (
              <Text style={[styles.statusBadge, { color: colors.warning }]}>
                Unreachable (Offline mode active)
              </Text>
            ) : serverStatus === 'checking' ? (
              <Text style={[styles.statusBadge, { color: colors.primary }]}>Checking...</Text>
            ) : null}
          </View>

          <TextInput
            value={apiInput}
            onChangeText={(val) => {
              setApiInput(val);
              if (serverStatus) setServerStatus(null);
            }}
            placeholder={DEFAULT_API_URL}
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[
              styles.urlInput,
              {
                backgroundColor: colors.surfaceAlt,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          <View style={styles.apiActions}>
            <TouchableOpacity
              style={[styles.smallBtnPrimary, { backgroundColor: colors.primaryDark }]}
              onPress={handleSaveApiUrl}
            >
              <Text style={styles.smallBtnPrimaryText}>{t('settings.saveUrl')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.smallBtnSecondary,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
              onPress={handleTestConnection}
            >
              <Text style={[styles.smallBtnSecondaryText, { color: colors.textSecondary }]}>
                {t('settings.test')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.smallBtnSecondary,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
              onPress={handleResetApiUrl}
            >
              <Text style={[styles.smallBtnSecondaryText, { color: colors.textSecondary }]}>
                {t('settings.reset')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SectionCard>

      {/* Notification Preferences */}
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
        {t('settings.notificationsSection')}
      </Text>
      <SectionCard>
        <SettingSwitchRow
          title={t('settings.enableNotifications')}
          subtitle={t('settings.enableNotificationsSub')}
          value={prefs.notificationsEnabled !== false}
          onValueChange={(val) => updateToggle('notificationsEnabled', val)}
        />
        <SettingSwitchRow
          title={t('settings.highRiskAlerts')}
          subtitle={t('settings.highRiskAlertsSub')}
          value={prefs.notificationsEnabled !== false && prefs.highRiskAlerts !== false}
          disabled={prefs.notificationsEnabled === false}
          onValueChange={(val) => updateToggle('highRiskAlerts', val)}
          divider={false}
        />
      </SectionCard>

      {/* Privacy Settings */}
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
        {t('settings.privacy')}
      </Text>
      <SectionCard>
        <SettingSwitchRow
          title={t('settings.maskHistory')}
          subtitle={t('settings.maskHistorySub')}
          value={Boolean(prefs.privacyMaskHistory)}
          onValueChange={(val) => updateToggle('privacyMaskHistory', val)}
        />
        <SettingSwitchRow
          title={t('settings.hideHomePreviews')}
          subtitle={t('settings.hideHomePreviewsSub')}
          value={Boolean(prefs.hideHomePreviews)}
          onValueChange={(val) => updateToggle('hideHomePreviews', val)}
        />

        <View style={styles.infoRow}>
          <Ionicons name="lock-closed-outline" size={20} color={colors.safe} />
          <View style={styles.infoBody}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {t('settings.privacyTitle')}
            </Text>
            <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
              {t('settings.privacyBody')}
            </Text>
          </View>
        </View>
      </SectionCard>

      {/* Storage Action */}
      <TouchableOpacity
        style={[
          styles.dangerCard,
          { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` },
        ]}
        onPress={handleClearHistoryPress}
      >
        <View style={styles.dangerLeft}>
          <Ionicons name="trash-outline" size={20} color={colors.danger} />
          <Text style={[styles.dangerText, { color: colors.danger }]}>
            {t('settings.clearHistoryBtn')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.danger} />
      </TouchableOpacity>

      {/* About ScamCheck */}
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
        {t('settings.about')}
      </Text>
      <SectionCard>
        <View
          style={[
            styles.infoRow,
            styles.rowDivider,
            { paddingBottom: SPACING.md, borderBottomColor: colors.border },
          ]}
        >
          <Ionicons name="shield-checkmark-outline" size={22} color={colors.primary} />
          <View style={styles.infoBody}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {t('settings.aboutTitle')}
            </Text>
            <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
              {t('settings.aboutBody')}
            </Text>
          </View>
        </View>

        <View style={[styles.versionRow, styles.rowDivider, { borderBottomColor: colors.border }]}>
          <Text style={[styles.versionLabel, { color: colors.textSecondary }]}>
            {t('settings.appVersion')}
          </Text>
          <Text style={[styles.versionValue, { color: colors.primary }]}>
            v{appVersion} (Expo SDK 58)
          </Text>
        </View>

        <TouchableOpacity
          style={styles.aboutLinkRow}
          onPress={() => navigation?.navigate('About')}
        >
          <Text style={[styles.aboutLinkText, { color: colors.primary }]}>
            {t('settings.openAboutPage')}
          </Text>
          <Ionicons name="chevron-forward" size={17} color={colors.primary} />
        </TouchableOpacity>
      </SectionCard>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: SPACING.xs + 2,
    marginTop: SPACING.sm,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs + 2,
  },
  rowDivider: {
    borderBottomWidth: 1,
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
  },
  rowSubtitle: {
    fontSize: 12.5,
    lineHeight: 18,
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
    borderRadius: RADIUS.sm,
    borderWidth: 1,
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
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  smallBtnSecondaryText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  dangerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  dangerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dangerText: {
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
  },
  versionValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  aboutLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 2,
  },
  aboutLinkText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
