import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import PrimaryButton from '../components/PrimaryButton';
import VoiceWaveform from '../components/VoiceWaveform';
import { useApp } from '../context/AppContext';
import { useVoiceController } from '../hooks/useVoiceController';
import { classifyInputContent } from '../services/shareIntake';
import { buildSpokenResultSummary, parseVoiceCommand } from '../services/voiceCommands';
import { RADIUS, SPACING } from '../constants/theme';

const SAMPLE_VOICE_COMMANDS = [
  'Check this message for scam.',
  'Is this link safe?',
  'Analyze this SMS.',
  'Read my scam analysis result.',
  'Open scan history.',
  'Open report scam screen.',
];

export default function VoiceAssistantScreen({ route, navigation }) {
  const {
    colors,
    language,
    t,
    localizeResult,
    sharedContext,
    latestScanResult,
  } = useApp();

  const initialPrefill = route?.params?.prefillText || '';
  const [reviewText, setReviewText] = useState(initialPrefill);
  const [detectMode, setDetectMode] = useState(
    route?.params?.mode ||
      (initialPrefill ? classifyInputContent(initialPrefill).mode : 'message')
  );
  const [commandFeedback, setCommandFeedback] = useState('');
  const [pendingNav, setPendingNav] = useState(null); // { target, label }

  const activeContextText =
    reviewText.trim() || sharedContext?.text || '';

  const handleVoiceCommandOrText = useCallback(
    async (spoken) => {
      const parsed = parseVoiceCommand(spoken, {
        hasContextText: Boolean(activeContextText),
      });

      if (parsed.type === 'empty') {
        setVoiceState('idle');
        return;
      }

      if (parsed.type === 'stop_speaking') {
        await stopSpeaking();
        setCommandFeedback(t('voice.cmdStopped'));
        return;
      }

      if (parsed.type === 'repeat_result') {
        if (latestScanResult) {
          const localized = localizeResult(latestScanResult);
          const summary = buildSpokenResultSummary(localized, language);
          setCommandFeedback(summary);
          await speakText(summary, language);
        } else {
          setVoiceState('idle');
          setCommandFeedback(t('voice.noResultToRead'));
        }
        return;
      }

      if (parsed.type === 'navigate') {
        setVoiceState('idle');
        if (!parsed.requiresConfirm) {
          navigation.navigate(parsed.target);
          return;
        }
        setPendingNav({
          target: parsed.target,
          label:
            parsed.target === 'ScanHistory'
              ? t('nav.scanHistory')
              : t('nav.reportScam'),
        });
        return;
      }

      if (parsed.type === 'analyze_context') {
        setVoiceState('idle');
        const textToUse = reviewText.trim() || sharedContext?.text || '';
        const modeToUse = parsed.mode || classifyInputContent(textToUse).mode;
        setReviewText(textToUse);
        setDetectMode(modeToUse);
        setCommandFeedback(t('voice.contextLoaded'));
        return;
      }

      if (parsed.type === 'prompt_for_input') {
        setVoiceState('idle');
        setDetectMode(parsed.mode || 'message');
        setCommandFeedback(t('voice.promptForContent'));
        return;
      }

      // Otherwise user spoke message/URL text directly -> show for review & confirmation
      setVoiceState('idle');
      setReviewText(parsed.text);
      setDetectMode(parsed.mode);
      setCommandFeedback(t('voice.reviewBeforeAnalyze'));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeContextText, reviewText, sharedContext, latestScanResult, language]
  );

  const {
    voiceState,
    setVoiceState,
    transcript,
    permissionDenied,
    statusMessage,
    lastSpokenText,
    runtimeSupport,
    startListening,
    stopListening,
    cancelVoice,
    speakText,
    stopSpeaking,
    replayLast,
  } = useVoiceController({
    language,
    onFinalTranscript: handleVoiceCommandOrText,
  });

  useEffect(() => {
    if (route?.params?.prefillText) {
      setReviewText(route.params.prefillText);
      const classified = classifyInputContent(route.params.prefillText);
      setDetectMode(route.params.mode || classified.mode);
      setCommandFeedback(t('voice.contextLoaded'));
    }
  }, [route?.params?.prefillText, route?.params?.mode, t]);

  useEffect(() => {
    if (transcript) {
      setReviewText(transcript);
    }
  }, [transcript]);

  // Stop listening & speaking whenever user leaves Voice Assistant screen
  useFocusEffect(
    useCallback(() => {
      return () => {
        cancelVoice();
      };
    }, [cancelVoice])
  );

  async function handleMicToggle() {
    if (voiceState === 'listening') {
      stopListening();
      return;
    }
    setPendingNav(null);
    setCommandFeedback('');
    await startListening();
  }

  function handleAnalyzePress() {
    const clean = reviewText.trim();
    if (clean.length < 3) {
      Alert.alert(
        t('voice.inputRequiredTitle'),
        t('voice.inputRequiredBody')
      );
      return;
    }

    const classified = classifyInputContent(clean);
    const chosenMode = detectMode === 'link' && !classified.ok ? 'message' : detectMode;
    navigation.navigate('Analysis', {
      text: clean,
      mode: chosenMode,
      autoSpeak: true,
    });
  }

  async function handleReadLatestResult() {
    if (!latestScanResult) {
      Alert.alert(t('voice.noResultTitle'), t('voice.noResultToRead'));
      return;
    }
    const localized = localizeResult(latestScanResult);
    const summary = buildSpokenResultSummary(localized, language);
    setCommandFeedback(summary);
    await speakText(summary, language);
  }

  const stateBadgeLabel =
    voiceState === 'listening'
      ? t('voice.stateListening')
      : voiceState === 'processing'
      ? t('voice.stateProcessing')
      : voiceState === 'speaking'
      ? t('voice.stateSpeaking')
      : t('voice.stateReady');

  const stateColor =
    voiceState === 'listening'
      ? colors.primary
      : voiceState === 'processing'
      ? colors.warning
      : voiceState === 'speaking'
      ? colors.safe
      : colors.textMuted;

  return (
    <ScreenContainer>
      <AppHeader title={t('voice.title')} subtitle={t('voice.subtitle')} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Main Microphone & Waveform Card */}
          <View
            style={[
              styles.heroCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.stateRow}>
              <View style={[styles.statePill, { backgroundColor: `${stateColor}22` }]}>
                <View style={[styles.stateDot, { backgroundColor: stateColor }]} />
                <Text style={[styles.stateText, { color: stateColor }]}>
                  {stateBadgeLabel}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleMicToggle}
              style={[
                styles.micCircle,
                {
                  backgroundColor:
                    voiceState === 'listening' ? colors.danger : colors.primary,
                  borderColor:
                    voiceState === 'listening'
                      ? `${colors.danger}55`
                      : `${colors.primary}55`,
                },
              ]}
            >
              <Ionicons
                name={voiceState === 'listening' ? 'mic' : 'mic-outline'}
                size={40}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            <Text style={[styles.speakPrompt, { color: colors.text }]}>
              {t('voice.speakPrompt')}
            </Text>

            <View style={styles.waveWrap}>
              <VoiceWaveform
                active={voiceState === 'listening' || voiceState === 'processing' || voiceState === 'speaking'}
                color={stateColor}
                mode={voiceState}
              />
            </View>

            {/* Stop Listening / Cancel / Replay / Stop Speaking Controls */}
            <View style={styles.controlsRow}>
              {voiceState === 'listening' ? (
                <TouchableOpacity
                  onPress={stopListening}
                  style={[styles.ctrlBtn, { backgroundColor: colors.warningBg, borderColor: `${colors.warning}55` }]}
                >
                  <Ionicons name="stop-circle-outline" size={16} color={colors.warning} />
                  <Text style={[styles.ctrlText, { color: colors.warning }]}>
                    {t('voice.stopListening')}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {voiceState !== 'idle' ? (
                <TouchableOpacity
                  onPress={cancelVoice}
                  style={[styles.ctrlBtn, { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` }]}
                >
                  <Ionicons name="close-circle-outline" size={16} color={colors.danger} />
                  <Text style={[styles.ctrlText, { color: colors.danger }]}>
                    {t('common.cancel')}
                  </Text>
                </TouchableOpacity>
              ) : null}

              {voiceState === 'speaking' ? (
                <TouchableOpacity
                  onPress={stopSpeaking}
                  style={[styles.ctrlBtn, { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` }]}
                >
                  <Ionicons name="volume-mute-outline" size={16} color={colors.danger} />
                  <Text style={[styles.ctrlText, { color: colors.danger }]}>
                    {t('voice.stopSpeaking')}
                  </Text>
                </TouchableOpacity>
              ) : lastSpokenText ? (
                <TouchableOpacity
                  onPress={replayLast}
                  style={[styles.ctrlBtn, { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` }]}
                >
                  <Ionicons name="refresh-outline" size={16} color={colors.primary} />
                  <Text style={[styles.ctrlText, { color: colors.primary }]}>
                    {t('voice.replay')}
                  </Text>
                </TouchableOpacity>
              ) : latestScanResult ? (
                <TouchableOpacity
                  onPress={handleReadLatestResult}
                  style={[styles.ctrlBtn, { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` }]}
                >
                  <Ionicons name="volume-high-outline" size={16} color={colors.primary} />
                  <Text style={[styles.ctrlText, { color: colors.primary }]}>
                    {t('voice.readResultBtn')}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>

            {!runtimeSupport.speechRecognitionAvailable || permissionDenied || statusMessage ? (
              <View
                style={[
                  styles.noticeBanner,
                  {
                    backgroundColor: permissionDenied ? colors.dangerBg : colors.surfaceAlt,
                    borderColor: permissionDenied ? `${colors.danger}55` : colors.border,
                  },
                ]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={permissionDenied ? colors.danger : colors.primary}
                />
                <Text style={[styles.noticeText, { color: colors.textSecondary }]}>
                  {statusMessage ||
                    (runtimeSupport.isExpoGo
                      ? t('voice.expoGoNotice')
                      : t('voice.manualFallbackNotice'))}
                </Text>
              </View>
            ) : null}

            {commandFeedback ? (
              <View
                style={[
                  styles.noticeBanner,
                  { backgroundColor: colors.safeBg, borderColor: `${colors.safe}44` },
                ]}
              >
                <Ionicons name="chatbubble-ellipses-outline" size={15} color={colors.safe} />
                <Text style={[styles.noticeText, { color: colors.text }]}>
                  {commandFeedback}
                </Text>
              </View>
            ) : null}

            {/* Confirmation prompt for navigation voice commands */}
            {pendingNav ? (
              <View
                style={[
                  styles.confirmBox,
                  { backgroundColor: colors.primarySoft, borderColor: colors.primary },
                ]}
              >
                <Text style={[styles.confirmText, { color: colors.text }]}>
                  {t('voice.confirmNavPrefix')}: {pendingNav.label}?
                </Text>
                <View style={styles.confirmActions}>
                  <TouchableOpacity
                    onPress={() => {
                      const target = pendingNav.target;
                      setPendingNav(null);
                      navigation.navigate(target);
                    }}
                    style={[styles.confirmBtn, { backgroundColor: colors.primaryDark }]}
                  >
                    <Text style={styles.confirmBtnText}>{t('voice.confirmBtn')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setPendingNav(null)}
                    style={[styles.confirmBtn, { backgroundColor: colors.surfaceAlt }]}
                  >
                    <Text style={[styles.confirmCancelText, { color: colors.textSecondary }]}>
                      {t('common.cancel')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : null}
          </View>

          {/* Shared Context Helper if user arrived after Share or Check Clipboard */}
          {sharedContext?.text && !reviewText ? (
            <TouchableOpacity
              onPress={() => {
                setReviewText(sharedContext.text);
                setDetectMode(sharedContext.mode || 'message');
                setCommandFeedback(t('voice.contextLoaded'));
              }}
              style={[
                styles.sharedHelperCard,
                { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
              ]}
            >
              <Ionicons name="share-social-outline" size={18} color={colors.primary} />
              <Text style={[styles.sharedHelperText, { color: colors.text }]} numberOfLines={2}>
                {t('voice.useSharedPrefix')}: "{sharedContext.text}"
              </Text>
            </TouchableOpacity>
          ) : null}

          {/* Recognized / Editable Message Review Box */}
          <View
            style={[
              styles.editorCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.editorTop}>
              <Text style={[styles.editorLabel, { color: colors.text }]}>
                {t('voice.recognizedLabel')}
              </Text>
              <View style={styles.modeSwitchRow}>
                <TouchableOpacity
                  onPress={() => setDetectMode('message')}
                  style={[
                    styles.miniModePill,
                    {
                      backgroundColor:
                        detectMode === 'message' ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: detectMode === 'message' ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: detectMode === 'message' ? colors.primary : colors.textSecondary,
                    }}
                  >
                    {t('scan.tabMessage')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setDetectMode('link')}
                  style={[
                    styles.miniModePill,
                    {
                      backgroundColor:
                        detectMode === 'link' ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: detectMode === 'link' ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: detectMode === 'link' ? colors.primary : colors.textSecondary,
                    }}
                  >
                    {t('scan.tabLink')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <TextInput
              value={reviewText}
              onChangeText={setReviewText}
              placeholder={t('voice.textPlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              textAlignVertical="top"
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.surfaceAlt,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <PrimaryButton
              title={
                detectMode === 'link'
                  ? t('scan.analyzeLink')
                  : t('scan.analyzeMessage')
              }
              icon="shield-checkmark-outline"
              onPress={handleAnalyzePress}
            />
          </View>

          {/* Safe Example Voice Commands */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t('voice.commandsTitle')}
          </Text>
          <View style={styles.chipsWrap}>
            {SAMPLE_VOICE_COMMANDS.map((cmd) => (
              <TouchableOpacity
                key={cmd}
                onPress={() => handleVoiceCommandOrText(cmd)}
                style={[
                  styles.cmdChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="mic-outline" size={13} color={colors.primary} />
                <Text style={[styles.cmdChipText, { color: colors.textSecondary }]}>
                  "{cmd}"
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Privacy Disclosure */}
          <View
            style={[
              styles.privacyCard,
              { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
            ]}
          >
            <Ionicons name="lock-closed-outline" size={18} color={colors.safe} />
            <View style={styles.privacyBody}>
              <Text style={[styles.privacyTitle, { color: colors.text }]}>
                {t('voice.privacyTitle')}
              </Text>
              <Text style={[styles.privacyText, { color: colors.textSecondary }]}>
                {t('voice.privacyBody')}
              </Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  heroCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  stateRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: SPACING.xs,
  },
  statePill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    gap: 6,
  },
  stateDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stateText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  micCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: SPACING.sm,
  },
  speakPrompt: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 4,
  },
  waveWrap: {
    marginVertical: SPACING.sm,
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  ctrlBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 5,
  },
  ctrlText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  noticeBanner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginTop: SPACING.sm + 2,
    gap: 8,
  },
  noticeText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
  },
  confirmBox: {
    width: '100%',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginTop: SPACING.sm,
  },
  confirmText: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 8,
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 8,
  },
  confirmBtn: {
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '700',
  },
  confirmCancelText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  sharedHelperCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginBottom: SPACING.md,
    gap: 8,
  },
  sharedHelperText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  editorCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  editorTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
    flexWrap: 'wrap',
    gap: 6,
  },
  editorLabel: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  modeSwitchRow: {
    flexDirection: 'row',
    gap: 6,
  },
  miniModePill: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  textInput: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    minHeight: 96,
    fontSize: 14,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: SPACING.xs + 2,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.md,
  },
  cmdChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 5,
  },
  cmdChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: 8,
  },
  privacyBody: {
    flex: 1,
  },
  privacyTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  privacyText: {
    fontSize: 12,
    lineHeight: 17,
  },
});
