import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import { LanguageChipGrid } from '../components/LanguageSelector';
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
          divider={false}
        />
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
