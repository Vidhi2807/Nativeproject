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
import AppHeader from '../components/AppHeader';
import { DEFAULT_API_URL } from '../services/api';
import {
  clearHistory,
  DEFAULT_PREFERENCES,
  getPreferences,
  savePreferences,
} from '../services/storage';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../i18n';
import appConfig from '../../app.json';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

export default function SettingsScreen({ navigation }) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [apiInput, setApiInput] = useState(DEFAULT_API_URL);
  const [serverStatus, setServerStatus] = useState(null); // null | 'checking' | 'online' | 'offline'
  const {
    themeMode,
    toggleTheme,
    language,
    setLanguage,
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
            refreshDashboardData();
            Alert.alert('History Cleared', 'All saved scans have been removed.');
          },
        },
      ]
    );
  }

  return (
    <ScreenContainer>
      <AppHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >

        {/* Preferences Section */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t('settings.preferences')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {/* Language Picker */}
          <View style={[styles.rowDivider, { borderBottomColor: colors.border }]}>
            <Text style={[styles.rowTitle, { color: colors.text }]}>
              {t('settings.languageLabel')}
            </Text>
            <Text style={[styles.rowSubtitle, { color: colors.textSecondary, marginBottom: 10 }]}>
              {t('settings.languageSub')}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {LANGUAGES.map((lang) => {
                const active = language === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    onPress={() => setLanguage(lang.code)}
                    style={{
                      minWidth: '30%',
                      flexGrow: 1,
                      paddingVertical: 9,
                      paddingHorizontal: 10,
                      borderRadius: RADIUS.sm,
                      borderWidth: 1.5,
                      alignItems: 'center',
                      backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13.5,
                        fontWeight: '700',
                        color: active ? colors.primary : colors.textSecondary,
                      }}
                    >
                      {lang.nativeLabel}
                    </Text>
                    {lang.englishName !== lang.nativeLabel ? (
                      <Text
                        style={{
                          fontSize: 10.5,
                          color: active ? colors.primary : colors.textMuted,
                          marginTop: 1,
                        }}
                      >
                        {lang.englishName}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={[styles.settingRow, styles.rowDivider, { borderBottomColor: colors.border }]}>
            <View style={styles.rowTextGroup}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('settings.lightTheme')}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {t('settings.lightThemeSub')}
              </Text>
            </View>
            <Switch
              value={themeMode === 'light'}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={themeMode === 'light' ? colors.primary : colors.textMuted}
            />
          </View>
          <View style={[styles.settingRow, styles.rowDivider, { borderBottomColor: colors.border }]}>
            <View style={styles.rowTextGroup}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('settings.saveHistory')}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {t('settings.saveHistorySub')}
              </Text>
            </View>
            <Switch
              value={prefs.saveHistory}
              onValueChange={(val) => updateToggle('saveHistory', val)}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={prefs.saveHistory ? colors.primary : colors.textMuted}
            />
          </View>

          <View style={[styles.settingRow, styles.rowDivider, { borderBottomColor: colors.border }]}>
            <View style={styles.rowTextGroup}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('settings.useBackend')}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {t('settings.useBackendSub')}
              </Text>
            </View>
            <Switch
              value={prefs.useBackendApi}
              onValueChange={(val) => updateToggle('useBackendApi', val)}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={prefs.useBackendApi ? colors.primary : colors.textMuted}
            />
          </View>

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
        </View>

        {/* Notification Preferences */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t('settings.notificationsSection')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.settingRow, styles.rowDivider, { borderBottomColor: colors.border }]}>
            <View style={styles.rowTextGroup}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('settings.enableNotifications')}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {t('settings.enableNotificationsSub')}
              </Text>
            </View>
            <Switch
              value={prefs.notificationsEnabled !== false}
              onValueChange={(val) => updateToggle('notificationsEnabled', val)}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={prefs.notificationsEnabled !== false ? colors.primary : colors.textMuted}
            />
          </View>

          <View style={styles.settingRow}>
            <View style={styles.rowTextGroup}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('settings.highRiskAlerts')}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {t('settings.highRiskAlertsSub')}
              </Text>
            </View>
            <Switch
              value={prefs.notificationsEnabled !== false && prefs.highRiskAlerts !== false}
              disabled={prefs.notificationsEnabled === false}
              onValueChange={(val) => updateToggle('highRiskAlerts', val)}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={
                prefs.notificationsEnabled !== false && prefs.highRiskAlerts !== false
                  ? colors.primary
                  : colors.textMuted
              }
            />
          </View>
        </View>

        {/* Privacy Settings */}
        <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
          {t('settings.privacy')}
        </Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.settingRow, styles.rowDivider, { borderBottomColor: colors.border }]}>
            <View style={styles.rowTextGroup}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('settings.maskHistory')}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {t('settings.maskHistorySub')}
              </Text>
            </View>
            <Switch
              value={Boolean(prefs.privacyMaskHistory)}
              onValueChange={(val) => updateToggle('privacyMaskHistory', val)}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={prefs.privacyMaskHistory ? colors.primary : colors.textMuted}
            />
          </View>

          <View style={[styles.settingRow, styles.rowDivider, { borderBottomColor: colors.border }]}>
            <View style={styles.rowTextGroup}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {t('settings.hideHomePreviews')}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {t('settings.hideHomePreviewsSub')}
              </Text>
            </View>
            <Switch
              value={Boolean(prefs.hideHomePreviews)}
              onValueChange={(val) => updateToggle('hideHomePreviews', val)}
              trackColor={{ false: colors.border, true: colors.primaryDark }}
              thumbColor={prefs.hideHomePreviews ? colors.primary : colors.textMuted}
            />
          </View>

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
        </View>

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
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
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
