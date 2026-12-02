import React, { useCallback } from 'react';
import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import { DashboardLanguageSwitcher } from '../components/LanguageSelector';
import SmartDetectionCard from '../components/SmartDetectionCard';
import VoiceAssistantCard from '../components/VoiceAssistantCard';
import { useApp } from '../context/AppContext';
import { useClipboardCheck } from '../hooks/useClipboardCheck';
import { useVoiceController } from '../hooks/useVoiceController';
import { buildSpokenResultSummary, parseVoiceCommand } from '../services/voiceCommands';
import { RADIUS, SPACING } from '../constants/theme';

const DAILY_AWARENESS_TIPS = [
  {
    title: 'Never Share OTPs for Refunds',
    body: 'OTPs authorize money leaving your account or login access—you never need to share an OTP to receive a refund.',
  },
  {
    title: 'Verify Urgent Bank Warnings',
    body: 'Scammers send fake "KYC expired" or "account blocked in 2 hours" messages. Always check your official banking app instead of tapping SMS links.',
  },
  {
    title: 'QR Codes Only Send Money',
    body: 'Scanning a QR code or entering your UPI PIN sends funds out—it is never required to receive prize money or payments.',
  },
  {
    title: 'Avoid Unknown APK Files',
    body: 'Never install ".apk" files sent over WhatsApp or SMS; malicious apps can read SMS OTPs and steal banking credentials.',
  },
];

const SAFETY_TIPS = [
  {
    icon: 'key-outline',
    colorKey: 'danger',
    titleKey: 'dashboard.tipGuardTitle',
    textKey: 'dashboard.tipGuardBody',
  },
  {
    icon: 'link-outline',
    colorKey: 'warning',
    titleKey: 'dashboard.tipDomainTitle',
    textKey: 'dashboard.tipDomainBody',
  },
  {
    icon: 'alarm-outline',
    colorKey: 'primary',
    titleKey: 'dashboard.tipPressureTitle',
    textKey: 'dashboard.tipPressureBody',
  },
];

function getGreeting(t) {
  const hour = new Date().getHours();
  if (hour < 12) return t('dashboard.greetingMorning');
  if (hour < 17) return t('dashboard.greetingAfternoon');
  return t('dashboard.greetingEvening');
}

function getDailyTip() {
  const day = new Date().getDate();
  return DAILY_AWARENESS_TIPS[day % DAILY_AWARENESS_TIPS.length];
}

function formatShortDate(isoString) {
  try {
    return new Date(isoString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function HomeScreen({ navigation }) {
  const {
    colors,
    user,
    prefs,
    historyStats,
    refreshDashboardData,
    language,
    sharedContext,
    latestScanResult,
    t,
    localizeResult,
  } = useApp();

  const { readAndClassifyClipboard } = useClipboardCheck();

  const handleDashboardVoiceResult = useCallback(
    async (spoken) => {
      const parsed = parseVoiceCommand(spoken, {
        hasContextText: Boolean(sharedContext?.text),
      });

      if (parsed.type === 'stop_speaking') {
        await stopSpeaking();
        return;
      }

      if (parsed.type === 'repeat_result') {
        if (latestScanResult) {
          const localized = localizeResult(latestScanResult);
          const summary = buildSpokenResultSummary(localized, language);
          await speakText(summary, language);
        } else {
          setVoiceState('idle');
          navigation.navigate('VoiceAssistant');
        }
        return;
      }

      if (parsed.type === 'navigate') {
        setVoiceState('idle');
        navigation.navigate(parsed.requiresConfirm ? 'VoiceAssistant' : parsed.target);
        return;
      }

      if (parsed.type === 'analyze_context' && sharedContext?.text) {
        setVoiceState('idle');
        navigation.navigate('VoiceAssistant', {
          prefillText: sharedContext.text,
          mode: parsed.mode || sharedContext.mode || 'message',
        });
        return;
      }

      if (parsed.type === 'analyze_transcript') {
        setVoiceState('idle');
        navigation.navigate('VoiceAssistant', {
          prefillText: parsed.text,
          mode: parsed.mode,
        });
        return;
      }

      setVoiceState('idle');
      navigation.navigate('VoiceAssistant');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sharedContext, latestScanResult, language]
  );

  const {
    voiceState,
    setVoiceState,
    transcript: dashTranscript,
    statusMessage: dashVoiceStatus,
    startListening: startDashListening,
    stopListening: stopDashListening,
    cancelVoice: cancelDashVoice,
    speakText,
    stopSpeaking,
  } = useVoiceController({
    language,
    onFinalTranscript: handleDashboardVoiceResult,
  });

  useFocusEffect(
    useCallback(() => {
      refreshDashboardData();
      return () => {
        cancelDashVoice();
      };
    }, [refreshDashboardData, cancelDashVoice])
  );

  async function handleDashboardClipboardCheck() {
    const classified = await readAndClassifyClipboard();
    if (!classified) return;

    const targetScreen = classified.mode === 'link' ? 'ScanLink' : 'ScanMessage';
    navigation.navigate(targetScreen, {
      mode: classified.mode,
      prefillText: classified.text,
      intakeSource: 'clipboard',
      intakeId: Date.now(),
    });
  }

  const dailyTip = getDailyTip();
  const displayName = user?.name || t('common.guestUser');

  return (
    <MainLayout
      title={t('dashboard.title')}
      subtitle={t('dashboard.subtitle')}
      scrollable
    >
      {/* Welcome & Profile Card */}
      <SectionCard>
        <View style={styles.welcomeTop}>
          <View style={styles.welcomeLeft}>
            <Text style={[styles.greeting, { color: colors.primary }]}>
              {getGreeting(t)}
            </Text>
            <Text style={[styles.welcomeName, { color: colors.text }]} numberOfLines={1}>
              {t('dashboard.welcome')}, {displayName}
            </Text>
            <Text style={[styles.welcomeSub, { color: colors.textSecondary }]}>
              {t('dashboard.welcomeSub')}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('Account')}
            style={[
              styles.avatarBtn,
              { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
            ]}
          >
            <Ionicons
              name={user ? 'person' : 'person-outline'}
              size={22}
              color={colors.primary}
            />
          </TouchableOpacity>
        </View>
      </SectionCard>

      {/* Instant 5-Language Switcher */}
      <DashboardLanguageSwitcher />

      {/* Quick Scan Action Buttons */}
      <View style={styles.quickActionsRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          style={styles.quickBtnWrap}
          onPress={() => navigation.navigate('ScanMessage')}
        >
          <LinearGradient
            colors={[colors.primaryDark, colors.primary]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.quickGradientBtn}
          >
            <Ionicons name="chatbox-ellipses-outline" size={24} color="#FFFFFF" />
            <Text style={styles.quickPrimaryTitle}>{t('dashboard.quickScanMessage')}</Text>
            <Text style={styles.quickPrimarySub}>{t('dashboard.quickScanMessageSub')}</Text>
          </LinearGradient>
        </TouchableOpacity>

        <View style={styles.btnGap} />

        <TouchableOpacity
          activeOpacity={0.85}
          style={[
            styles.quickSecondaryBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={() => navigation.navigate('ScanLink')}
        >
          <View style={[styles.secondaryIconBox, { backgroundColor: `${colors.accent}22` }]}>
            <Ionicons name="link-outline" size={22} color={colors.accent} />
          </View>
          <Text style={[styles.quickSecondaryTitle, { color: colors.text }]}>
            {t('dashboard.quickScanLink')}
          </Text>
          <Text style={[styles.quickSecondarySub, { color: colors.textSecondary }]}>
            {t('dashboard.quickScanLinkSub')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Quick Scan QR Action Bar */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('QrScanner')}
        style={[
          styles.qrQuickCard,
          { backgroundColor: colors.surface, borderColor: `${colors.primary}55` },
        ]}
      >
        <View style={[styles.qrQuickIcon, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="qr-code-outline" size={22} color={colors.primary} />
        </View>
        <View style={styles.qrQuickBody}>
          <Text style={[styles.qrQuickTitle, { color: colors.text }]}>
            {t('dashboard.quickScanQr')}
          </Text>
          <Text style={[styles.qrQuickSub, { color: colors.textSecondary }]}>
            {t('dashboard.quickScanQrSub')}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.primary} />
      </TouchableOpacity>

      {/* Smart Scam Detection: Check Clipboard & Share to ScamCheck */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('smart.sectionTitle')}
        </Text>
      </View>
      <SmartDetectionCard onCheckClipboard={handleDashboardClipboardCheck} />

      {/* Talk to ScamCheck: Interactive Voice Assistant */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('voice.dashboardTitle')}
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('VoiceAssistant')}>
          <Text style={[styles.linkText, { color: colors.primary }]}>
            {t('voice.openAssistant')}
          </Text>
        </TouchableOpacity>
      </View>
      <VoiceAssistantCard
        compact
        voiceState={voiceState}
        transcript={dashTranscript}
        statusMessage={dashVoiceStatus}
        onMicPress={() =>
          voiceState === 'listening' ? stopDashListening() : startDashListening()
        }
        onStopListening={stopDashListening}
        onCancel={cancelDashVoice}
        onOpenFullScreen={() =>
          navigation.navigate('VoiceAssistant', {
            prefillText: dashTranscript || sharedContext?.text || '',
            mode: sharedContext?.mode || 'message',
          })
        }
      />

      {/* Scan Statistics Overview */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('dashboard.scanOverview')}
        </Text>
        <Text style={[styles.sectionCaption, { color: colors.textMuted }]}>
          {t('dashboard.deviceHistory')}
        </Text>
      </View>

      <View style={styles.statsRow}>
        {[
          { value: historyStats.totalScans, label: t('dashboard.totalScans'), color: colors.primary },
          { value: historyStats.suspiciousCount, label: t('dashboard.suspicious'), color: colors.danger },
          { value: historyStats.safeCount, label: t('dashboard.noRedFlags'), color: colors.safe },
        ].map((stat, idx) => (
          <React.Fragment key={stat.label}>
            {idx > 0 ? <View style={styles.statGap} /> : null}
            <View
              style={[
                styles.statCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.statNumber, { color: stat.color }]}>{stat.value}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
                {stat.label}
              </Text>
            </View>
          </React.Fragment>
        ))}
      </View>

      {/* Daily Awareness Tip */}
      <SectionCard
        backgroundColor={colors.surfaceAlt}
        borderColor={`${colors.primary}44`}
      >
        <View style={styles.awarenessTop}>
          <View style={[styles.awarenessBadge, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="bulb-outline" size={16} color={colors.primary} />
            <Text style={[styles.awarenessBadgeText, { color: colors.primary }]}>
              {t('dashboard.dailyTipBadge')}
            </Text>
          </View>
          <TouchableOpacity onPress={() => navigation.navigate('LearnScams')}>
            <Text style={[styles.linkText, { color: colors.primary }]}>
              {t('common.learnMore')}
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.awarenessTitle, { color: colors.text }]}>{dailyTip.title}</Text>
        <Text style={[styles.awarenessBody, { color: colors.textSecondary }]}>
          {dailyTip.body}
        </Text>
      </SectionCard>

      {/* Shortcuts: Report a Scam & Safety Center */}
      <View style={styles.shortcutsRow}>
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => navigation.navigate('ReportScam')}
          style={[
            styles.shortcutCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.shortcutIcon, { backgroundColor: colors.dangerBg }]}>
            <Ionicons name="flag-outline" size={20} color={colors.danger} />
          </View>
          <View style={styles.shortcutText}>
            <Text style={[styles.shortcutTitle, { color: colors.text }]}>
              {t('dashboard.reportScam')}
            </Text>
            <Text style={[styles.shortcutSub, { color: colors.textSecondary }]}>
              {t('dashboard.reportScamSub')}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={styles.btnGap} />

        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => navigation.navigate('SafetyCenter')}
          style={[
            styles.shortcutCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={[styles.shortcutIcon, { backgroundColor: colors.safeBg }]}>
            <Ionicons name="shield-half-outline" size={20} color={colors.safe} />
          </View>
          <View style={styles.shortcutText}>
            <Text style={[styles.shortcutTitle, { color: colors.text }]}>
              {t('dashboard.safetyCenter')}
            </Text>
            <Text style={[styles.shortcutSub, { color: colors.textSecondary }]}>
              {t('dashboard.safetyCenterSub')}
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Recent Scan History */}
      <View style={styles.sectionHeader}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('dashboard.recentHistory')}
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('History')}>
          <Text style={[styles.linkText, { color: colors.primary }]}>
            {t('common.viewAll')}
          </Text>
        </TouchableOpacity>
      </View>

      {historyStats.recentScans.length === 0 ? (
        <SectionCard style={styles.emptyRecent}>
          <Ionicons name="time-outline" size={22} color={colors.textMuted} />
          <Text style={[styles.emptyRecentText, { color: colors.textSecondary }]}>
            {t('dashboard.noRecent')}
          </Text>
        </SectionCard>
      ) : (
        <SectionCard style={styles.recentListCard}>
          {historyStats.recentScans.map((item, idx) => {
            const loc = localizeResult(item.analysis);
            const sev = loc?.severity;
            const badgeColor =
              sev === 'danger'
                ? colors.danger
                : sev === 'warning'
                ? colors.warning
                : colors.safe;
            return (
              <TouchableOpacity
                key={item.id}
                onPress={() =>
                  navigation.navigate('Result', {
                    inputText: item.inputText,
                    analysis: item.analysis,
                    source: item.source,
                    fromHistory: true,
                  })
                }
                style={[
                  styles.recentRow,
                  idx < historyStats.recentScans.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <View style={[styles.recentDot, { backgroundColor: badgeColor }]} />
                <View style={styles.recentBody}>
                  <Text
                    style={[styles.recentPreview, { color: colors.text }]}
                    numberOfLines={1}
                  >
                    {prefs.hideHomePreviews ? t('settings.privacyHiddenText') : item.inputText}
                  </Text>
                  <Text style={[styles.recentMeta, { color: badgeColor }]}>
                    {loc?.verdict} • {loc?.score ?? 0}/100 • {formatShortDate(item.createdAt)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
              </TouchableOpacity>
            );
          })}
        </SectionCard>
      )}

      {/* Latest Safety Tips */}
      <View style={[styles.sectionHeader, { marginTop: SPACING.xs }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('dashboard.latestTips')}
        </Text>
      </View>
      <SectionCard style={styles.tipsCard}>
        {SAFETY_TIPS.map((tip, index) => {
          const accent = colors[tip.colorKey];
          return (
            <View
              key={tip.titleKey}
              style={[
                styles.tipRow,
                index < SAFETY_TIPS.length - 1 && {
                  borderBottomWidth: 1,
                  borderBottomColor: colors.border,
                },
              ]}
            >
              <View style={[styles.tipIcon, { backgroundColor: `${accent}20` }]}>
                <Ionicons name={tip.icon} size={18} color={accent} />
              </View>
              <View style={styles.tipContent}>
                <Text style={[styles.tipTitle, { color: colors.text }]}>
                  {t(tip.titleKey)}
                </Text>
                <Text style={[styles.tipText, { color: colors.textSecondary }]}>
                  {t(tip.textKey)}
                </Text>
              </View>
            </View>
          );
        })}
      </SectionCard>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  welcomeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  welcomeLeft: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  greeting: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  welcomeName: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  welcomeSub: {
    fontSize: 12.5,
    marginTop: 2,
    lineHeight: 17,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  quickBtnWrap: {
    flex: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  quickGradientBtn: {
    padding: SPACING.md,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  quickPrimaryTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 8,
  },
  quickPrimarySub: {
    color: 'rgba(255,255,255,0.84)',
    fontSize: 11.5,
    marginTop: 2,
  },
  btnGap: {
    width: SPACING.sm + 2,
  },
  quickSecondaryBtn: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    minHeight: 112,
    justifyContent: 'space-between',
  },
  secondaryIconBox: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickSecondaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    marginTop: 8,
  },
  quickSecondarySub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  qrQuickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  qrQuickIcon: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrQuickBody: {
    flex: 1,
    marginHorizontal: SPACING.sm + 2,
  },
  qrQuickTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  qrQuickSub: {
    fontSize: 12,
    marginTop: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs + 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionCaption: {
    fontSize: 12,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  statGap: {
    width: SPACING.sm,
  },
  statCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 22,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 3,
    textAlign: 'center',
  },
  awarenessTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs + 2,
  },
  awarenessBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  awarenessBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginLeft: 5,
  },
  awarenessTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  awarenessBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  shortcutsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 4,
  },
  shortcutIcon: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  shortcutText: {
    flex: 1,
  },
  shortcutTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  shortcutSub: {
    fontSize: 11.5,
    marginTop: 1,
  },
  emptyRecent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  emptyRecentText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 13,
    lineHeight: 19,
  },
  recentListCard: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 0,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm + 2,
  },
  recentDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    marginRight: SPACING.sm + 2,
  },
  recentBody: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  recentPreview: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  recentMeta: {
    fontSize: 11.5,
    fontWeight: '700',
    marginTop: 2,
  },
  tipsCard: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 0,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm + 2,
  },
  tipIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
    marginTop: 2,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  tipText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
});
