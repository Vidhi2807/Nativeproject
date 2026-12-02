import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import StatusBanner from '../components/StatusBanner';
import VoiceAssistantCard from '../components/VoiceAssistantCard';
import PrimaryButton from '../components/PrimaryButton';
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
  const { colors, language, t, localizeResult, sharedContext, latestScanResult } = useApp();

  const initialPrefill = route?.params?.prefillText || '';
  const [reviewText, setReviewText] = useState(initialPrefill);
  const [detectMode, setDetectMode] = useState(
    route?.params?.mode ||
      (initialPrefill ? classifyInputContent(initialPrefill).mode : 'message')
  );
  const [commandFeedback, setCommandFeedback] = useState('');
  const [pendingNav, setPendingNav] = useState(null);

  const activeContextText = reviewText.trim() || sharedContext?.text || '';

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
      Alert.alert(t('voice.inputRequiredTitle'), t('voice.inputRequiredBody'));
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

  const noticeText =
    statusMessage ||
    (!runtimeSupport.speechRecognitionAvailable || permissionDenied
      ? runtimeSupport.isExpoGo
        ? t('voice.expoGoNotice')
        : t('voice.manualFallbackNotice')
      : '');

  return (
    <MainLayout
      title={t('voice.title')}
      subtitle={t('voice.subtitle')}
      scrollable
      keyboardAware
    >
      <VoiceAssistantCard
        voiceState={voiceState}
        transcript={transcript}
        statusMessage={statusMessage}
        lastSpokenText={lastSpokenText}
        hasLatestResult={Boolean(latestScanResult)}
        onMicPress={handleMicToggle}
        onStopListening={stopListening}
        onCancel={cancelVoice}
        onStopSpeaking={stopSpeaking}
        onReplay={replayLast}
        onReadLatest={handleReadLatestResult}
      >
        <StatusBanner
          variant={permissionDenied ? 'danger' : 'info'}
          message={noticeText}
          style={styles.innerBanner}
        />

        <StatusBanner
          variant="safe"
          icon="chatbubble-ellipses-outline"
          message={commandFeedback}
          style={styles.innerBanner}
        />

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
      </VoiceAssistantCard>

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

      <SectionCard>
        <View style={styles.editorTop}>
          <Text style={[styles.editorLabel, { color: colors.text }]}>
            {t('voice.recognizedLabel')}
          </Text>
          <View style={styles.modeSwitchRow}>
            {[
              { id: 'message', label: t('scan.tabMessage') },
              { id: 'link', label: t('scan.tabLink') },
            ].map((m) => {
              const active = detectMode === m.id;
              return (
                <TouchableOpacity
                  key={m.id}
                  onPress={() => setDetectMode(m.id)}
                  style={[
                    styles.miniModePill,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.surfaceAlt,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: active ? colors.primary : colors.textSecondary,
                    }}
                  >
                    {m.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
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
          title={detectMode === 'link' ? t('scan.analyzeLink') : t('scan.analyzeMessage')}
          icon="shield-checkmark-outline"
          onPress={handleAnalyzePress}
        />
      </SectionCard>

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

      <SectionCard backgroundColor={colors.surfaceAlt} style={styles.privacyCard}>
        <Ionicons name="lock-closed-outline" size={18} color={colors.safe} />
        <View style={styles.privacyBody}>
          <Text style={[styles.privacyTitle, { color: colors.text }]}>
            {t('voice.privacyTitle')}
          </Text>
          <Text style={[styles.privacyText, { color: colors.textSecondary }]}>
            {t('voice.privacyBody')}
          </Text>
        </View>
      </SectionCard>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  innerBanner: {
    width: '100%',
    marginBottom: 0,
    marginTop: 4,
  },
  confirmBox: {
    width: '100%',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    marginTop: 4,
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
