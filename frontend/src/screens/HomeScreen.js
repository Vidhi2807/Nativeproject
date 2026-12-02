import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import { useApp } from '../context/AppContext';
import { LANGUAGES } from '../i18n';
import { classifyInputContent } from '../services/shareIntake';
import { getShareRuntimeSupport } from '../services/shareRuntime';
import { useVoiceController } from '../hooks/useVoiceController';
import { buildSpokenResultSummary, parseVoiceCommand } from '../services/voiceCommands';
import VoiceWaveform from '../components/VoiceWaveform';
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
    serverHealth,
    refreshDashboardData,
    language,
    setLanguage,
    sharedContext,
    setSharedContext,
    latestScanResult,
    t,
    localizeResult,
  } = useApp();
  const [langModalVisible, setLangModalVisible] = useState(false);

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
        if (!parsed.requiresConfirm) {
          navigation.navigate(parsed.target);
        } else {
          navigation.navigate('VoiceAssistant');
        }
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

  const dailyTip = getDailyTip();
  const isBackendOnline = Boolean(serverHealth?.ok);
  const displayName = user?.name || t('common.guestUser');
  const activeLang = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
  const activeLangDisplay =
    activeLang.englishName && activeLang.englishName !== activeLang.nativeLabel
      ? `${activeLang.nativeLabel} • ${activeLang.englishName}`
      : activeLang.nativeLabel;
  const shareSupport = getShareRuntimeSupport();

  async function handleDashboardClipboardCheck() {
    try {
      const clipText = await Clipboard.getStringAsync();
      const classified = classifyInputContent(clipText);
      if (!classified.ok) {
        Alert.alert(t('smart.clipboardEmptyTitle'), t('smart.clipboardEmptyBody'));
        return;
      }

      setSharedContext?.({
        text: classified.text,
        mode: classified.mode,
        source: 'clipboard',
      });

      const targetScreen = classified.mode === 'link' ? 'ScanLink' : 'ScanMessage';
      navigation.navigate(targetScreen, {
        mode: classified.mode,
        prefillText: classified.text,
        intakeSource: 'clipboard',
        intakeId: Date.now(),
      });
    } catch {
      Alert.alert(t('smart.clipboardErrorTitle'), t('smart.clipboardErrorBody'));
    }
  }

  return (
    <ScreenContainer>
      <AppHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Welcome & Profile Card */}
        <View
          style={[
            styles.welcomeCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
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

          {/* Security Status Strip */}
          <View
            style={[
              styles.statusBar,
              {
                backgroundColor: isBackendOnline ? colors.safeBg : colors.primarySoft,
                borderColor: isBackendOnline ? `${colors.safe}44` : `${colors.primary}44`,
              },
            ]}
          >
            <Ionicons
              name={isBackendOnline ? 'cloud-done-outline' : 'shield-checkmark-outline'}
              size={16}
              color={isBackendOnline ? colors.safe : colors.primary}
            />
            <Text
              style={[
                styles.statusText,
                { color: isBackendOnline ? colors.safe : colors.primary },
              ]}
            >
              {isBackendOnline
                ? t('dashboard.statusOnline')
                : prefs.useBackendApi
                ? t('dashboard.statusOnDevice')
                : t('dashboard.statusOffline')}
            </Text>
          </View>
        </View>

        {/* Quick Dashboard Language Switcher */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => setLangModalVisible(true)}
          style={[
            styles.languageBar,
            {
              backgroundColor: colors.surface,
              borderColor: `${colors.primary}66`,
            },
          ]}
        >
          <View style={styles.languageBarLeft}>
            <View style={[styles.languageGlobeBox, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="globe-outline" size={20} color={colors.primary} />
            </View>
            <View style={styles.languageBarText}>
              <Text style={[styles.languageBarLabel, { color: colors.textMuted }]}>
                {t('dashboard.languageBarLabel')}
              </Text>
              <Text style={[styles.languageBarValue, { color: colors.text }]} numberOfLines={1}>
                {activeLangDisplay}
              </Text>
            </View>
          </View>
          <View style={[styles.languageChangePill, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.languageChangeText, { color: colors.primary }]}>
              {t('dashboard.changeLanguage')}
            </Text>
            <Ionicons name="chevron-down" size={14} color={colors.primary} />
          </View>
        </TouchableOpacity>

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

        {/* Smart Scam Detection: Share to ScamCheck & Check Clipboard */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('smart.sectionTitle')}
          </Text>
        </View>
        <View
          style={[
            styles.smartCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleDashboardClipboardCheck}
            style={[
              styles.clipboardBtn,
              {
                backgroundColor: colors.primarySoft,
                borderColor: `${colors.primary}66`,
              },
            ]}
          >
            <View style={[styles.smartIconCircle, { backgroundColor: colors.primary }]}>
              <Ionicons name="clipboard-outline" size={20} color="#FFFFFF" />
            </View>
            <View style={styles.smartBtnBody}>
              <Text style={[styles.smartBtnTitle, { color: colors.text }]}>
                {t('smart.checkClipboardBtn')}
              </Text>
              <Text style={[styles.smartBtnSub, { color: colors.textSecondary }]}>
                {t('smart.checkClipboardSub')}
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color={colors.primary} />
          </TouchableOpacity>

          <View
            style={[
              styles.shareInfoBox,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <View style={styles.shareTopRow}>
              <View style={styles.shareTitleRow}>
                <Ionicons name="share-social-outline" size={17} color={colors.accent} />
                <Text style={[styles.shareTitle, { color: colors.text }]}>
                  {t('smart.shareTitle')}
                </Text>
              </View>
              <View
                style={[
                  styles.shareBadge,
                  {
                    backgroundColor: shareSupport.nativeShareSupported
                      ? colors.safeBg
                      : colors.warningBg,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.shareBadgeText,
                    {
                      color: shareSupport.nativeShareSupported
                        ? colors.safe
                        : colors.warning,
                    },
                  ]}
                >
                  {shareSupport.nativeShareSupported
                    ? t('smart.shareStatusNative')
                    : t('smart.shareStatusDevBuild')}
                </Text>
              </View>
            </View>
            <Text style={[styles.shareStepsText, { color: colors.textSecondary }]}>
              {t('smart.shareSteps')}
            </Text>
          </View>

          <View style={styles.smartPrivacyRow}>
            <Ionicons name="lock-closed-outline" size={13} color={colors.textMuted} />
            <Text style={[styles.smartPrivacyText, { color: colors.textMuted }]}>
              {t('smart.privacyNote')}
            </Text>
          </View>
        </View>

        {/* Talk to ScamCheck — Dashboard Voice Assistant */}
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
        <View
          style={[
            styles.voiceCard,
            { backgroundColor: colors.surface, borderColor: `${colors.primary}55` },
          ]}
        >
          <View style={styles.voiceTopRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => {
                if (voiceState === 'listening') {
                  stopDashListening();
                } else {
                  startDashListening();
                }
              }}
              style={[
                styles.bigMicBtn,
                {
                  backgroundColor:
                    voiceState === 'listening' ? colors.danger : colors.primary,
                  borderColor:
                    voiceState === 'listening'
                      ? `${colors.danger}44`
                      : `${colors.primary}44`,
                },
              ]}
            >
              <Ionicons
                name={voiceState === 'listening' ? 'mic' : 'mic-outline'}
                size={30}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <View style={styles.voiceTextCol}>
              <Text style={[styles.voicePromptText, { color: colors.text }]}>
                {t('voice.speakPrompt')}
              </Text>
              <View style={styles.voiceStateChips}>
                {[
                  { id: 'listening', label: t('voice.stateListening'), color: colors.primary },
                  { id: 'processing', label: t('voice.stateProcessing'), color: colors.warning },
                  { id: 'speaking', label: t('voice.stateSpeaking'), color: colors.safe },
                ].map((st) => {
                  const active = voiceState === st.id;
                  return (
                    <View
                      key={st.id}
                      style={[
                        styles.miniStateChip,
                        {
                          backgroundColor: active ? `${st.color}22` : colors.surfaceAlt,
                          borderColor: active ? st.color : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 10.5,
                          fontWeight: '700',
                          color: active ? st.color : colors.textMuted,
                        }}
                      >
                        {st.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>

          <VoiceWaveform
            active={
              voiceState === 'listening' ||
              voiceState === 'processing' ||
              voiceState === 'speaking'
            }
            color={
              voiceState === 'speaking'
                ? colors.safe
                : voiceState === 'processing'
                ? colors.warning
                : colors.primary
            }
            mode={voiceState}
          />

          {dashTranscript ? (
            <Text style={[styles.dashTranscriptText, { color: colors.textSecondary }]} numberOfLines={2}>
              "{dashTranscript}"
            </Text>
          ) : null}

          {dashVoiceStatus ? (
            <Text style={[styles.dashVoiceStatusText, { color: colors.warning }]}>
              {dashVoiceStatus}
            </Text>
          ) : null}

          <View style={styles.voiceBtnsRow}>
            <TouchableOpacity
              onPress={stopDashListening}
              style={[
                styles.voiceActionBtn,
                {
                  backgroundColor: colors.warningBg,
                  borderColor: `${colors.warning}44`,
                  opacity: voiceState === 'listening' ? 1 : 0.65,
                },
              ]}
            >
              <Ionicons name="stop-circle-outline" size={15} color={colors.warning} />
              <Text style={[styles.voiceActionText, { color: colors.warning }]}>
                {t('voice.stopListening')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={cancelDashVoice}
              style={[
                styles.voiceActionBtn,
                { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}44` },
              ]}
            >
              <Ionicons name="close-circle-outline" size={15} color={colors.danger} />
              <Text style={[styles.voiceActionText, { color: colors.danger }]}>
                {t('common.cancel')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() =>
                navigation.navigate('VoiceAssistant', {
                  prefillText: dashTranscript || sharedContext?.text || '',
                  mode: sharedContext?.mode || 'message',
                })
              }
              style={[
                styles.voiceActionBtn,
                { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}44` },
              ]}
            >
              <Ionicons name="create-outline" size={15} color={colors.primary} />
              <Text style={[styles.voiceActionText, { color: colors.primary }]}>
                {t('voice.openAssistant')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Real Scan Statistics */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('dashboard.scanOverview')}
          </Text>
          <Text style={[styles.sectionCaption, { color: colors.textMuted }]}>
            {t('dashboard.deviceHistory')}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNumber, { color: colors.primary }]}>
              {historyStats.totalScans}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t('dashboard.totalScans')}
            </Text>
          </View>

          <View style={styles.statGap} />

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNumber, { color: colors.danger }]}>
              {historyStats.suspiciousCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t('dashboard.suspicious')}
            </Text>
          </View>

          <View style={styles.statGap} />

          <View
            style={[
              styles.statCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.statNumber, { color: colors.safe }]}>
              {historyStats.safeCount}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>
              {t('dashboard.noRedFlags')}
            </Text>
          </View>
        </View>

        {/* Daily Cybersecurity Awareness Card */}
        <View
          style={[
            styles.awarenessCard,
            { backgroundColor: colors.surfaceAlt, borderColor: `${colors.primary}44` },
          ]}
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
          <Text style={[styles.awarenessTitle, { color: colors.text }]}>
            {dailyTip.title}
          </Text>
          <Text style={[styles.awarenessBody, { color: colors.textSecondary }]}>
            {dailyTip.body}
          </Text>
        </View>

        {/* Quick Access: Report a Scam & Safety Center */}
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
          <View
            style={[
              styles.emptyRecent,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="time-outline" size={22} color={colors.textMuted} />
            <Text style={[styles.emptyRecentText, { color: colors.textSecondary }]}>
              {t('dashboard.noRecent')}
            </Text>
          </View>
        ) : (
          <View
            style={[
              styles.recentListCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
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
                      {loc?.verdict} • {loc?.score ?? 0}/100 •{' '}
                      {formatShortDate(item.createdAt)}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Latest Safety Tips */}
        <View style={[styles.sectionHeader, { marginTop: SPACING.md }]}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('dashboard.latestTips')}
          </Text>
        </View>
        <View
          style={[
            styles.tipsCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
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
        </View>
      </ScrollView>

      {/* Dashboard Language Picker Modal */}
      <Modal
        visible={langModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLangModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setLangModalVisible(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => {}}
          >
            <View style={styles.modalHeader}>
              <View style={styles.modalHeaderLeft}>
                <View style={[styles.languageGlobeBox, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="language-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.modalTitleGroup}>
                  <Text style={[styles.modalTitle, { color: colors.text }]}>
                    {t('dashboard.chooseLanguageTitle')}
                  </Text>
                  <Text style={[styles.modalSub, { color: colors.textSecondary }]}>
                    {t('dashboard.chooseLanguageSub')}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setLangModalVisible(false)}
                style={[styles.modalCloseBtn, { backgroundColor: colors.surfaceAlt }]}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={styles.langList}>
              {LANGUAGES.map((lang) => {
                const selected = language === lang.code;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    activeOpacity={0.82}
                    onPress={async () => {
                      await setLanguage(lang.code);
                      setLangModalVisible(false);
                    }}
                    style={[
                      styles.langOptionRow,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceAlt,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <View>
                      <Text
                        style={[
                          styles.langNativeText,
                          { color: selected ? colors.primary : colors.text },
                        ]}
                      >
                        {lang.nativeLabel}
                      </Text>
                      <Text style={[styles.langEnglishText, { color: colors.textSecondary }]}>
                        {lang.englishName}
                      </Text>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'ellipse-outline'}
                      size={22}
                      color={selected ? colors.primary : colors.textMuted}
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  welcomeCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  welcomeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm + 2,
  },
  welcomeLeft: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  greeting: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  welcomeName: {
    fontSize: 21,
    fontWeight: '800',
    marginTop: 2,
  },
  welcomeSub: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  avatarBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 7,
    flex: 1,
  },
  quickActionsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  quickBtnWrap: {
    flex: 1,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
  },
  quickGradientBtn: {
    padding: SPACING.md,
    minHeight: 118,
    justifyContent: 'space-between',
  },
  quickPrimaryTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: SPACING.sm,
  },
  quickPrimarySub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11.5,
  },
  btnGap: {
    width: SPACING.sm,
  },
  quickSecondaryBtn: {
    flex: 1,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    minHeight: 118,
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
    marginTop: SPACING.sm,
  },
  quickSecondarySub: {
    fontSize: 11.5,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionCaption: {
    fontSize: 12,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  statCard: {
    flex: 1,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
  },
  statGap: {
    width: SPACING.xs + 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  awarenessCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  awarenessTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    fontSize: 15.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  awarenessBody: {
    fontSize: 13,
    lineHeight: 19,
  },
  shortcutsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
  },
  shortcutIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  shortcutText: {
    flex: 1,
  },
  shortcutTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  shortcutSub: {
    fontSize: 11,
    marginTop: 1,
  },
  emptyRecent: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  emptyRecentText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 13,
    lineHeight: 19,
  },
  recentListCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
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
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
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
  languageBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  languageBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.sm,
  },
  languageGlobeBox: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  languageBarText: {
    flex: 1,
  },
  languageBarLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  languageBarValue: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 1,
  },
  languageChangePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: 11,
    paddingVertical: 6,
    gap: 4,
  },
  languageChangeText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'flex-end',
    padding: SPACING.md,
  },
  modalSheet: {
    borderRadius: RADIUS.xl || RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modalHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: SPACING.sm,
  },
  modalTitleGroup: {
    flex: 1,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: '800',
  },
  modalSub: {
    fontSize: 12.5,
    lineHeight: 17,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  langList: {
    gap: 8,
  },
  langOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
  },
  langNativeText: {
    fontSize: 15.5,
    fontWeight: '800',
  },
  langEnglishText: {
    fontSize: 12,
    marginTop: 1,
  },
  smartCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm + 2,
  },
  clipboardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
  },
  smartIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  smartBtnBody: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  smartBtnTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  smartBtnSub: {
    fontSize: 12,
    marginTop: 1,
  },
  shareInfoBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
  },
  shareTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  shareTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shareTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  shareBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  shareBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  shareStepsText: {
    fontSize: 12,
    lineHeight: 18,
  },
  smartPrivacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smartPrivacyText: {
    fontSize: 11.5,
    flex: 1,
  },
  voiceCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  voiceTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  bigMicBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  voiceTextCol: {
    flex: 1,
  },
  voicePromptText: {
    fontSize: 14.5,
    fontWeight: '800',
    marginBottom: 6,
  },
  voiceStateChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  miniStateChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  dashTranscriptText: {
    fontSize: 12.5,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  dashVoiceStatusText: {
    fontSize: 12,
    textAlign: 'center',
  },
  voiceBtnsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 2,
  },
  voiceActionBtn: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 7,
    gap: 4,
  },
  voiceActionText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
