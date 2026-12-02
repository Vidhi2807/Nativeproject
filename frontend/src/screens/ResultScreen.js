import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import RiskMeter from '../components/RiskMeter';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { buildSpokenResultSummary } from '../services/voiceCommands';
import { speakTextWithFallback, stopSpeakingNow } from '../services/voiceRuntime';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const SEVERITY_CONFIG = {
  danger: {
    color: COLORS.danger,
    bg: COLORS.dangerBg,
    icon: 'alert-circle',
    border: 'rgba(239, 68, 68, 0.45)',
    label: 'High Risk Severity',
  },
  warning: {
    color: COLORS.warning,
    bg: COLORS.warningBg,
    icon: 'warning',
    border: 'rgba(245, 158, 11, 0.45)',
    label: 'Moderate Risk Severity',
  },
  safe: {
    color: COLORS.safe,
    bg: COLORS.safeBg,
    icon: 'shield-checkmark',
    border: 'rgba(34, 197, 94, 0.45)',
    label: 'Low Observed Risk',
  },
};

function getDefaultAvoidActions(severity) {
  if (severity === 'danger') {
    return [
      'Do not share OTP, PIN, CVV, passwords, or banking details.',
      'Do not pay any processing fee or approve UPI collect requests.',
      'Do not tap suspicious links or install APK or remote-access apps.',
    ];
  }
  if (severity === 'warning') {
    return [
      'Avoid clicking links directly inside the message.',
      'Avoid sending advance fees, personal IDs, or verification codes.',
    ];
  }
  return [
    'Avoid assuming an unknown message is 100% safe.',
    'Never share OTPs, PINs, or passwords with anyone.',
  ];
}

function formatScanDate(isoString) {
  try {
    return new Date(isoString || Date.now()).toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'Just now';
  }
}

export default function ResultScreen({ route, navigation }) {
  const {
    analysis: rawAnalysis,
    inputText = '',
    source = 'local',
    fromHistory = false,
    autoSpeak = false,
  } = route.params || {};
  const { colors, language, isReportSaved, toggleSaveReport, t, localizeResult } = useApp();
  const analysis = useMemo(() => localizeResult(rawAnalysis), [localizeResult, rawAnalysis]);

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsNotice, setTtsNotice] = useState('');
  const autoSpokenRef = useRef(false);

  const handleSpeakResult = useCallback(async () => {
    if (!analysis) return;
    const summary = buildSpokenResultSummary(analysis, language);
    if (!summary) return;

    setTtsNotice('');
    setIsSpeaking(true);
    const res = await speakTextWithFallback(summary, language, {
      onStart: () => setIsSpeaking(true),
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
    if (res?.fallbackNotice) {
      setTtsNotice(res.fallbackNotice);
    }
  }, [analysis, language]);

  const handleStopSpeaking = useCallback(async () => {
    await stopSpeakingNow();
    setIsSpeaking(false);
  }, []);

  useEffect(() => {
    if (autoSpeak && analysis && !autoSpokenRef.current) {
      autoSpokenRef.current = true;
      handleSpeakResult();
    }
  }, [autoSpeak, analysis, handleSpeakResult]);

  useFocusEffect(
    useCallback(() => {
      return () => {
        stopSpeakingNow();
        setIsSpeaking(false);
      };
    }, [])
  );

  if (!analysis) {
    return (
      <ScreenContainer style={styles.emptyCenter}>
        <Ionicons name="document-text-outline" size={44} color={colors.textMuted} />
        <Text style={[TYPOGRAPHY.title, styles.emptyTitle, { color: colors.text }]}>
          No Result Available
        </Text>
        <Text style={[TYPOGRAPHY.body, styles.emptyText, { color: colors.textSecondary }]}>
          Run a message or link check from the scanner to view a safety report.
        </Text>
        <TouchableOpacity
          style={[styles.backFallbackBtn, { backgroundColor: colors.primaryDark }]}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backFallbackText}>Go Back</Text>
        </TouchableOpacity>
      </ScreenContainer>
    );
  }

  const theme = SEVERITY_CONFIG[analysis.severity] || SEVERITY_CONFIG.safe;
  const severityLabel =
    analysis.severity === 'danger'
      ? t('result.highSeverity')
      : analysis.severity === 'warning'
      ? t('result.modSeverity')
      : t('result.lowSeverity');
  const findings = analysis.findings || [];
  const reasons = analysis.reasons || [];
  const patterns = analysis.detectedPatterns || [];
  const urlsFound = analysis.urlsFound || [];
  const avoidActions =
    analysis.avoidActions && analysis.avoidActions.length > 0
      ? analysis.avoidActions
      : getDefaultAvoidActions(analysis.severity);
  const nextSteps = analysis.nextSteps || [];
  const saved = isReportSaved(inputText);
  const scanTimeText = formatScanDate(analysis.analyzedAt);

  async function handleSaveReport() {
    const nowSaved = await toggleSaveReport({ inputText, analysis, source });
    Alert.alert(
      nowSaved ? 'Report Saved' : 'Removed from Saved Reports',
      nowSaved
        ? 'You can revisit this report anytime from Saved Reports in the menu.'
        : 'This report was removed from your Saved Reports.'
    );
  }

  async function handleShareReport() {
    const warningsText =
      reasons.length > 0
        ? reasons.map((r) => `• ${r}`).join('\n')
        : '• No common red flags matched preliminary rules.';
    const recText = nextSteps.map((s) => `• ${s}`).join('\n');

    const message = [
      'ScamCheck Analysis Report',
      `Verdict: ${analysis.verdict}`,
      `Risk Score: ${analysis.score}/100 (${theme.label})`,
      `Scanned: ${scanTimeText}`,
      '',
      'Warning Signs:',
      warningsText,
      '',
      'Safety Recommendation:',
      recText,
      '',
      'Note: Educational rule-based check only; never guarantees 100% safety.',
    ].join('\n');

    try {
      await Share.share({ message, title: 'ScamCheck Report' });
    } catch {
      Alert.alert('Share Unavailable', 'Could not open share dialog.');
    }
  }

  function handleScanAnother() {
    if (fromHistory) {
      navigation.goBack();
      return;
    }
    navigation.navigate('DrawerRoot', {
      screen: analysis.mode === 'link' ? 'ScanLink' : 'ScanMessage',
    });
  }

  return (
    <ScreenContainer>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[
            styles.backIconBtn,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          {t('result.reportTitle')}
        </Text>
        <View
          style={[
            styles.sourceBadge,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sourceText, { color: colors.primary }]}>
            {fromHistory ? 'Saved' : source === 'backend' ? 'API' : 'On-Device'}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Verdict & Animated Circular Gauge Card */}
        <View
          style={[
            styles.verdictCard,
            { backgroundColor: colors.surface, borderColor: theme.border },
          ]}
        >
          <View style={styles.verdictHeader}>
            <View style={[styles.verdictIconBox, { backgroundColor: theme.bg }]}>
              <Ionicons name={theme.icon} size={30} color={theme.color} />
            </View>
            <View style={styles.verdictTextGroup}>
              <View style={styles.verdictMetaRow}>
                <Text style={[styles.verdictLabel, { color: colors.textMuted }]}>
                  {t('result.verdictLabel')}
                </Text>
                <View style={[styles.sevPill, { backgroundColor: theme.bg }]}>
                  <Text style={[styles.sevPillText, { color: theme.color }]}>
                    {severityLabel}
                  </Text>
                </View>
              </View>
              <Text style={[styles.verdictTitle, { color: theme.color }]}>
                {analysis.verdict}
              </Text>
            </View>
          </View>

          <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
            {analysis.summary}
          </Text>

          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
            <Text style={[styles.dateText, { color: colors.textMuted }]}>
              {t('result.scannedOn')} {scanTimeText}
            </Text>
          </View>

          <RiskMeter score={analysis.score} color={theme.color} />
        </View>

        {/* Voice Readout Controls */}
        <View
          style={[
            styles.voiceBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.voiceBarTop}>
            <View style={styles.voiceBarLeft}>
              <Ionicons
                name={isSpeaking ? 'volume-high' : 'volume-medium-outline'}
                size={19}
                color={isSpeaking ? colors.safe : colors.primary}
              />
              <Text style={[styles.voiceBarTitle, { color: colors.text }]}>
                {isSpeaking ? t('voice.stateSpeaking') : t('voice.readResultTitle')}
              </Text>
            </View>
            <View style={styles.voiceBarActions}>
              <TouchableOpacity
                onPress={handleSpeakResult}
                style={[styles.voiceMiniBtn, { backgroundColor: colors.primarySoft }]}
              >
                <Ionicons name="play-outline" size={14} color={colors.primary} />
                <Text style={[styles.voiceMiniText, { color: colors.primary }]}>
                  {t('voice.replay')}
                </Text>
              </TouchableOpacity>
              {isSpeaking ? (
                <TouchableOpacity
                  onPress={handleStopSpeaking}
                  style={[styles.voiceMiniBtn, { backgroundColor: colors.dangerBg }]}
                >
                  <Ionicons name="stop-circle-outline" size={14} color={colors.danger} />
                  <Text style={[styles.voiceMiniText, { color: colors.danger }]}>
                    {t('voice.stopSpeaking')}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
          {ttsNotice ? (
            <Text style={[styles.ttsNoticeText, { color: colors.textMuted }]}>
              {ttsNotice}
            </Text>
          ) : null}
        </View>

        {/* Share & Save Quick Action Bar */}
        <View style={styles.quickActionRow}>
          <TouchableOpacity
            onPress={handleSaveReport}
            style={[
              styles.quickActionBtn,
              {
                backgroundColor: saved ? colors.primarySoft : colors.surface,
                borderColor: saved ? colors.primary : colors.border,
              },
            ]}
          >
            <Ionicons
              name={saved ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={saved ? colors.primary : colors.text}
            />
            <Text
              style={[
                styles.quickActionText,
                { color: saved ? colors.primary : colors.text },
              ]}
            >
              {saved ? t('result.savedReport') : t('result.saveReport')}
            </Text>
          </TouchableOpacity>

          <View style={{ width: SPACING.sm }} />

          <TouchableOpacity
            onPress={handleShareReport}
            style={[
              styles.quickActionBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="share-social-outline" size={18} color={colors.primary} />
            <Text style={[styles.quickActionText, { color: colors.text }]}>
              {t('result.shareReport')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Checked Content Preview */}
        {inputText ? (
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cardHeader}>
              <Ionicons name="document-text-outline" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('result.checkedContent')}
              </Text>
            </View>
            <View
              style={[
                styles.messageBox,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.messagePreview, { color: colors.textSecondary }]} numberOfLines={5}>
                {inputText}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Warning Signs & Why Content Is Suspicious */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Ionicons name="alert-circle-outline" size={18} color={theme.color} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('result.warningSigns')}
            </Text>
          </View>

          {findings.length > 0 ? (
            findings.map((finding, index) => (
              <View
                key={`${finding.id}-${index}`}
                style={[
                  styles.findingItem,
                  { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  index === findings.length - 1 && { marginBottom: 0 },
                ]}
              >
                <View style={styles.findingHeader}>
                  <Text style={[styles.findingPattern, { color: theme.color }]} numberOfLines={1}>
                    Matched: &quot;{finding.pattern}&quot;
                  </Text>
                  <Text style={[styles.findingPoints, { color: theme.color }]}>
                    +{finding.points} pts
                  </Text>
                </View>
                <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                  {finding.reason}
                </Text>
              </View>
            ))
          ) : reasons.length > 0 ? (
            reasons.map((reason, index) => (
              <View key={`${reason}-${index}`} style={styles.bulletRow}>
                <Ionicons
                  name="alert-circle-outline"
                  size={17}
                  color={theme.color}
                  style={styles.bulletIcon}
                />
                <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                  {reason}
                </Text>
              </View>
            ))
          ) : (
            <View style={styles.bulletRow}>
              <Ionicons
                name="checkmark-circle-outline"
                size={17}
                color={colors.safe}
                style={styles.bulletIcon}
              />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                {t('result.noFlagsText')}
              </Text>
            </View>
          )}
        </View>

        {/* Domain & HTTPS Inspection */}
        {analysis.linkInspection ? (
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cardHeader}>
              <Ionicons name="globe-outline" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                {t('result.domainInspection')}
              </Text>
            </View>

            <View style={{ gap: 8 }}>
              <View style={styles.kvRow}>
                <Text style={[styles.kvLabel, { color: colors.textMuted }]}>
                  {t('result.domain')}
                </Text>
                <Text style={[styles.kvValue, { color: colors.text }]} numberOfLines={1}>
                  {analysis.linkInspection.hostname}
                </Text>
              </View>

              <View style={styles.kvRow}>
                <Text style={[styles.kvLabel, { color: colors.textMuted }]}>
                  {t('result.transport')}
                </Text>
                <Text
                  style={[
                    styles.kvValue,
                    { color: analysis.linkInspection.usesHttps ? colors.primary : colors.warning },
                  ]}
                >
                  {analysis.linkInspection.usesHttps
                    ? t('result.httpsTransport')
                    : t('result.httpTransport')}
                </Text>
              </View>

              <View style={styles.kvRow}>
                <Text style={[styles.kvLabel, { color: colors.textMuted }]}>
                  {t('result.reputationApi')}
                </Text>
                <Text
                  style={[
                    styles.kvValue,
                    {
                      color:
                        analysis.reputation?.status === 'flagged'
                          ? colors.danger
                          : analysis.reputation?.checked
                          ? colors.safe
                          : colors.textSecondary,
                    },
                  ]}
                >
                  {analysis.reputation?.status === 'flagged'
                    ? `Flagged (${analysis.reputation.provider})`
                    : analysis.reputation?.checked
                    ? `No match (${analysis.reputation.provider})`
                    : t('result.repNotConfigured')}
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.httpsBox,
                { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
              ]}
            >
              <Text style={[styles.httpsNoteText, { color: colors.textSecondary }]}>
                {analysis.linkInspection.httpsNote} ScamCheck never opens submitted URLs automatically.
              </Text>
            </View>
          </View>
        ) : null}

        {/* Detected Patterns & Extracted URLs */}
        {patterns.length > 0 || urlsFound.length > 0 ? (
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.cardHeader}>
              <Ionicons name="search-outline" size={18} color={colors.warning} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                Detected Patterns &amp; Links
              </Text>
            </View>

            {patterns.length > 0 ? (
              <View style={styles.chipsWrap}>
                {patterns.map((pattern, index) => (
                  <View
                    key={`${pattern}-${index}`}
                    style={[
                      styles.patternChip,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.patternText, { color: theme.color }]}>
                      {pattern}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {urlsFound.length > 0 ? (
              <View style={[styles.urlsBlock, { borderTopColor: colors.border }]}>
                <Text style={[styles.subLabel, { color: colors.textMuted }]}>
                  Extracted URLs (Non-clickable for your safety)
                </Text>
                {urlsFound.map((url) => (
                  <View
                    key={url}
                    style={[styles.urlRow, { backgroundColor: colors.surfaceAlt }]}
                  >
                    <Ionicons name="link-outline" size={15} color={colors.primary} />
                    <Text style={[styles.urlText, { color: colors.primary }]} numberOfLines={2}>
                      {url}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* What You Should Avoid Doing */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: `${colors.danger}44` },
          ]}
        >
          <View style={styles.cardHeader}>
            <Ionicons name="hand-left-outline" size={18} color={colors.danger} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('result.avoidTitle')}
            </Text>
          </View>

          {avoidActions.map((item) => (
            <View key={item} style={styles.bulletRow}>
              <Ionicons
                name="close-circle-outline"
                size={17}
                color={colors.danger}
                style={styles.bulletIcon}
              />
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>{item}</Text>
            </View>
          ))}
        </View>

        {/* Recommended Next Steps */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.cardHeader}>
            <Ionicons name="checkmark-done-circle-outline" size={18} color={colors.safe} />
            <Text style={[styles.cardTitle, { color: colors.text }]}>
              {t('result.nextStepsTitle')}
            </Text>
          </View>

          {nextSteps.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <View style={[styles.stepBadge, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.stepNumber, { color: colors.primary }]}>
                  {index + 1}
                </Text>
              </View>
              <Text style={[styles.bulletText, { color: colors.textSecondary }]}>{step}</Text>
            </View>
          ))}
        </View>

        {/* Educational Rule Limitation Disclaimer */}
        <View
          style={[
            styles.disclaimerBox,
            { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}44` },
          ]}
        >
          <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
          <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
            {analysis.disclaimer ||
              'Preliminary educational check only. Rule-based detection cannot guarantee that a message or link is 100% safe.'}
          </Text>
        </View>

        {/* Footer Actions */}
        <View style={styles.footerAction}>
          {analysis.score >= 30 ? (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate('DrawerRoot', {
                  screen: 'ReportScam',
                  params: { prefillContent: inputText },
                })
              }
              style={[
                styles.reportBtn,
                { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` },
              ]}
            >
              <Ionicons name="flag-outline" size={18} color={colors.danger} />
              <Text style={[styles.reportBtnText, { color: colors.danger }]}>
                {t('result.reportCommunity')}
              </Text>
            </TouchableOpacity>
          ) : null}

          <PrimaryButton
            title={fromHistory ? t('result.backToSaved') : t('result.scanAnother')}
            icon={fromHistory ? 'arrow-back-outline' : 'refresh-outline'}
            onPress={handleScanAnother}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  emptyCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    marginTop: SPACING.sm,
  },
  emptyText: {
    marginTop: 6,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  backFallbackBtn: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
  },
  backFallbackText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  backIconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  sourceBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  sourceText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  verdictCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  verdictHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
  },
  verdictIconBox: {
    width: 54,
    height: 54,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  verdictTextGroup: {
    flex: 1,
  },
  verdictMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  verdictLabel: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  sevPill: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  sevPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  verdictTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 3,
  },
  summaryText: {
    fontSize: 14,
    lineHeight: 20,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: SPACING.sm,
  },
  dateText: {
    fontSize: 12,
    marginLeft: 6,
  },
  quickActionRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  quickActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: 12,
  },
  quickActionText: {
    fontSize: 13.5,
    fontWeight: '700',
    marginLeft: 7,
  },
  sectionCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  },
  messageBox: {
    borderRadius: RADIUS.sm,
    padding: SPACING.sm + 2,
    borderWidth: 1,
  },
  messagePreview: {
    fontSize: 13,
    lineHeight: 19,
  },
  findingItem: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.xs + 4,
  },
  findingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  findingPattern: {
    fontSize: 12.5,
    fontWeight: '800',
    flex: 1,
    paddingRight: 8,
  },
  findingPoints: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs + 4,
  },
  bulletIcon: {
    marginTop: 2,
    marginRight: SPACING.sm,
  },
  bulletText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
  },
  kvRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kvLabel: {
    fontSize: 12.5,
  },
  kvValue: {
    fontSize: 12.5,
    fontWeight: '700',
    maxWidth: '68%',
  },
  httpsBox: {
    marginTop: SPACING.sm + 2,
    padding: SPACING.sm,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
  },
  httpsNoteText: {
    fontSize: 12,
    lineHeight: 17,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  patternChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  patternText: {
    fontSize: 12,
    fontWeight: '700',
  },
  urlsBlock: {
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  urlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    padding: SPACING.xs + 3,
    marginBottom: 6,
  },
  urlText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12.5,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
    marginTop: 1,
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '800',
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  disclaimerText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 12.5,
    lineHeight: 18,
  },
  footerAction: {
    marginTop: SPACING.xs,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    marginBottom: SPACING.sm + 2,
  },
  reportBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
    marginLeft: 8,
  },
  voiceBar: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    marginBottom: SPACING.md,
  },
  voiceBarTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  voiceBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  voiceBarTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  voiceBarActions: {
    flexDirection: 'row',
    gap: 8,
  },
  voiceMiniBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  voiceMiniText: {
    fontSize: 12,
    fontWeight: '700',
  },
  ttsNoticeText: {
    fontSize: 11.5,
    marginTop: 6,
  },
});
