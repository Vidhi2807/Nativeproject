import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import VoiceWaveform from './VoiceWaveform';
import { RADIUS, SPACING } from '../constants/theme';

/**
 * Reusable interactive Talk to ScamCheck Voice Assistant panel shared between
 * HomeScreen Dashboard and VoiceAssistantScreen.
 */
export default function VoiceAssistantCard({
  voiceState = 'idle',
  transcript = '',
  statusMessage = '',
  lastSpokenText = '',
  hasLatestResult = false,
  onMicPress,
  onStopListening,
  onCancel,
  onStopSpeaking,
  onReplay,
  onReadLatest,
  onOpenFullScreen,
  compact = false,
  children,
}) {
  const { colors, t } = useApp();

  const stateColor =
    voiceState === 'listening'
      ? colors.primary
      : voiceState === 'processing'
      ? colors.warning
      : voiceState === 'speaking'
      ? colors.safe
      : colors.textMuted;

  const stateChips = [
    { id: 'listening', label: t('voice.stateListening'), color: colors.primary },
    { id: 'processing', label: t('voice.stateProcessing'), color: colors.warning },
    { id: 'speaking', label: t('voice.stateSpeaking'), color: colors.safe },
  ];

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface, borderColor: `${colors.primary}55` },
      ]}
    >
      <View style={[styles.topArea, compact && styles.topRowCompact]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onMicPress}
          style={[
            compact ? styles.micCompact : styles.micLarge,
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
            size={compact ? 30 : 40}
            color="#FFFFFF"
          />
        </TouchableOpacity>

        <View style={compact ? styles.textColCompact : styles.textColCentered}>
          <Text
            style={[
              styles.promptText,
              compact && styles.promptCompact,
              { color: colors.text },
            ]}
          >
            {t('voice.speakPrompt')}
          </Text>

          <View style={[styles.chipsRow, !compact && styles.chipsCentered]}>
            {stateChips.map((chip) => {
              const active = voiceState === chip.id;
              return (
                <View
                  key={chip.id}
                  style={[
                    styles.stateChip,
                    {
                      backgroundColor: active ? `${chip.color}22` : colors.surfaceAlt,
                      borderColor: active ? chip.color : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 10.5,
                      fontWeight: '700',
                      color: active ? chip.color : colors.textMuted,
                    }}
                  >
                    {chip.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>

      <VoiceWaveform
        active={voiceState !== 'idle'}
        color={stateColor}
        mode={voiceState}
      />

      {compact && transcript ? (
        <Text
          style={[styles.transcriptPreview, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          "{transcript}"
        </Text>
      ) : null}

      {compact && statusMessage ? (
        <Text style={[styles.compactStatus, { color: colors.warning }]}>
          {statusMessage}
        </Text>
      ) : null}

      <View style={styles.controlsRow}>
        {(compact || voiceState === 'listening') ? (
          <TouchableOpacity
            onPress={onStopListening}
            style={[
              styles.ctrlBtn,
              {
                backgroundColor: colors.warningBg,
                borderColor: `${colors.warning}55`,
                opacity: voiceState === 'listening' ? 1 : 0.65,
              },
            ]}
          >
            <Ionicons name="stop-circle-outline" size={15} color={colors.warning} />
            <Text style={[styles.ctrlText, { color: colors.warning }]}>
              {t('voice.stopListening')}
            </Text>
          </TouchableOpacity>
        ) : null}

        {(compact || voiceState !== 'idle') ? (
          <TouchableOpacity
            onPress={onCancel}
            style={[
              styles.ctrlBtn,
              { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` },
            ]}
          >
            <Ionicons name="close-circle-outline" size={15} color={colors.danger} />
            <Text style={[styles.ctrlText, { color: colors.danger }]}>
              {t('common.cancel')}
            </Text>
          </TouchableOpacity>
        ) : null}

        {voiceState === 'speaking' && onStopSpeaking ? (
          <TouchableOpacity
            onPress={onStopSpeaking}
            style={[
              styles.ctrlBtn,
              { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` },
            ]}
          >
            <Ionicons name="volume-mute-outline" size={15} color={colors.danger} />
            <Text style={[styles.ctrlText, { color: colors.danger }]}>
              {t('voice.stopSpeaking')}
            </Text>
          </TouchableOpacity>
        ) : !compact && lastSpokenText && onReplay ? (
          <TouchableOpacity
            onPress={onReplay}
            style={[
              styles.ctrlBtn,
              { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
            ]}
          >
            <Ionicons name="refresh-outline" size={15} color={colors.primary} />
            <Text style={[styles.ctrlText, { color: colors.primary }]}>
              {t('voice.replay')}
            </Text>
          </TouchableOpacity>
        ) : !compact && hasLatestResult && onReadLatest ? (
          <TouchableOpacity
            onPress={onReadLatest}
            style={[
              styles.ctrlBtn,
              { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
            ]}
          >
            <Ionicons name="volume-high-outline" size={15} color={colors.primary} />
            <Text style={[styles.ctrlText, { color: colors.primary }]}>
              {t('voice.readResultBtn')}
            </Text>
          </TouchableOpacity>
        ) : null}

        {compact && onOpenFullScreen ? (
          <TouchableOpacity
            onPress={onOpenFullScreen}
            style={[
              styles.ctrlBtn,
              { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
            ]}
          >
            <Ionicons name="create-outline" size={15} color={colors.primary} />
            <Text style={[styles.ctrlText, { color: colors.primary }]}>
              {t('voice.openAssistant')}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  topArea: {
    alignItems: 'center',
  },
  topRowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  micLarge: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs + 2,
  },
  micCompact: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textColCompact: {
    flex: 1,
  },
  textColCentered: {
    alignItems: 'center',
  },
  promptText: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  promptCompact: {
    fontSize: 14.5,
    textAlign: 'left',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  chipsCentered: {
    justifyContent: 'center',
  },
  stateChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  transcriptPreview: {
    fontSize: 12.5,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  compactStatus: {
    fontSize: 12,
    textAlign: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
    marginTop: 2,
  },
  ctrlBtn: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 7,
    gap: 4,
  },
  ctrlText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
