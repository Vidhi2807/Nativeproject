import React, { useEffect, useRef, useState } from 'react';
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
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import PrimaryButton from '../components/PrimaryButton';
import { isValidLinkInput } from '../utils/scamAnalyzer';
import { classifyInputContent } from '../services/shareIntake';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const MESSAGE_EXAMPLES = [
  {
    label: 'OTP Scam',
    text: 'URGENT: Your bank account will be blocked in 2 hours! Share your OTP immediately at http://bit.ly/bank-kyc-help',
  },
  {
    label: 'UPI / QR Scam',
    text: 'Congratulations! Approve this collect request or scan this QR code to receive Rs 2000 cashback from prize@ybl urgently!',
  },
  {
    label: 'Fake KYC',
    text: 'Dear customer, your KYC is expired and SIM will be blocked today only. Update at http://sbi-kyc-help.xyz/login',
  },
  {
    label: 'Prize Scam',
    text: 'You won a lucky draw jackpot iPhone! Pay Rs 499 processing fee today only to claim your prize.',
  },
  {
    label: 'Safe Message',
    text: 'Your OTP verification was successful. Paid Rs.500 for lunch today, see you at 5pm.',
  },
];

const LINK_EXAMPLES = [
  {
    label: 'Lookalike URL',
    text: 'http://paytm-kyc-verify.xyz/login',
  },
  {
    label: 'Shortened URL',
    text: 'https://bit.ly/3xYzAbc',
  },
  {
    label: 'APK Link',
    text: 'http://192.168.1.20/rewards-update.apk',
  },
  {
    label: 'Official URL',
    text: 'https://www.onlinesbi.sbi',
  },
];

export default function ScanScreen({ route, navigation, initialMode = 'message' }) {
  const { colors, t, setSharedContext } = useApp();
  const routeMode = route?.params?.mode || initialMode;
  const prefillText = route?.params?.prefillText;
  const intakeSource = route?.params?.intakeSource;
  const intakeId = route?.params?.intakeId;

  const [checkMode, setCheckMode] = useState(routeMode);
  const [inputText, setInputText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [intakeBanner, setIntakeBanner] = useState('');
  const inputRef = useRef(null);
  const lastIntakeIdRef = useRef(null);

  useEffect(() => {
    setCheckMode(routeMode);
    setErrorMessage('');
  }, [routeMode]);

  // Apply incoming shared content or dashboard clipboard check cleanly without duplicates
  useEffect(() => {
    if (!intakeId || !prefillText || intakeId === lastIntakeIdRef.current) {
      return;
    }
    lastIntakeIdRef.current = intakeId;
    const classified = classifyInputContent(prefillText);
    if (!classified.ok) return;

    setCheckMode(routeMode || classified.mode);
    setInputText(classified.text);
    setErrorMessage('');
    setSharedContext?.({
      text: classified.text,
      mode: routeMode || classified.mode,
      source: intakeSource || 'share',
    });
    setIntakeBanner(
      intakeSource === 'share'
        ? t('smart.bannerShared')
        : t('smart.bannerClipboard')
    );
  }, [intakeId, prefillText, routeMode, intakeSource, t, setSharedContext]);

  const isLinkMode = checkMode === 'link';
  const examples = isLinkMode ? LINK_EXAMPLES : MESSAGE_EXAMPLES;

  const placeholderText = isLinkMode
    ? 'Paste a suspicious link here (e.g. https://bit.ly/free-prize)...'
    : 'Paste a suspicious SMS, WhatsApp message, or UPI payment request here...';

  async function handlePasteClipboard() {
    try {
      const clipText = await Clipboard.getStringAsync();
      const classified = classifyInputContent(clipText);
      if (!classified.ok) {
        Alert.alert(t('smart.clipboardEmptyTitle'), t('smart.clipboardEmptyBody'));
        return;
      }
      setCheckMode(classified.mode);
      setInputText(classified.text);
      setErrorMessage('');
      setSharedContext?.({
        text: classified.text,
        mode: classified.mode,
        source: 'clipboard',
      });
      setIntakeBanner(t('smart.bannerClipboard'));
    } catch {
      Alert.alert(t('smart.clipboardErrorTitle'), t('smart.clipboardErrorBody'));
    }
  }

  function handleAnalyzePress() {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setErrorMessage(
        isLinkMode
          ? 'Please paste a URL before analyzing.'
          : 'Please paste or type a message before analyzing.'
      );
      return;
    }

    if (trimmed.length < 3) {
      setErrorMessage('Please enter at least 3 characters so ScamCheck can analyze it.');
      return;
    }

    if (isLinkMode && !isValidLinkInput(trimmed)) {
      if (/\s/.test(trimmed)) {
        setErrorMessage(
          'That looks like a full message. Switch to "Check Message" or paste a single URL.'
        );
      } else {
        setErrorMessage(
          'Please enter a valid link (for example: https://example.com or bit.ly/test).'
        );
      }
      return;
    }

    setErrorMessage('');
    navigation.navigate('Analysis', {
      text: trimmed,
      mode: checkMode,
    });
  }

  function handleQrNotice() {
    Alert.alert(
      'QR Scanner Coming Soon',
      'Camera QR scanning will be added in a future update. You can copy any URL from a QR code and tap Paste here to check it.'
    );
  }

  return (
    <ScreenContainer>
      <AppHeader
        title={isLinkMode ? t('scan.titleLink') : t('scan.titleMessage')}
        subtitle={t('tagline')}
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Mode Switcher */}
          <View
            style={[
              styles.modeTabs,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.modeTab,
                checkMode === 'message' && { backgroundColor: colors.primarySoft },
              ]}
              onPress={() => {
                setCheckMode('message');
                setErrorMessage('');
              }}
            >
              <Ionicons
                name="chatbox-ellipses-outline"
                size={16}
                color={checkMode === 'message' ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.modeTabText,
                  { color: checkMode === 'message' ? colors.primary : colors.textSecondary },
                ]}
              >
                {t('scan.tabMessage')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.modeTab,
                checkMode === 'link' && { backgroundColor: colors.primarySoft },
              ]}
              onPress={() => {
                setCheckMode('link');
                setErrorMessage('');
              }}
            >
              <Ionicons
                name="link-outline"
                size={16}
                color={checkMode === 'link' ? colors.primary : colors.textSecondary}
              />
              <Text
                style={[
                  styles.modeTabText,
                  { color: checkMode === 'link' ? colors.primary : colors.textSecondary },
                ]}
              >
                {t('scan.tabLink')}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.heading, { color: colors.text }]}>
            {isLinkMode ? t('scan.headingLink') : t('scan.headingMessage')}
          </Text>
          <Text style={[styles.subtext, { color: colors.textSecondary }]}>
            {isLinkMode ? t('scan.subLink') : t('scan.subMessage')}
          </Text>

          {intakeBanner ? (
            <View
              style={[
                styles.intakeBanner,
                { backgroundColor: colors.safeBg, borderColor: `${colors.safe}55` },
              ]}
            >
              <Ionicons name="checkmark-circle-outline" size={16} color={colors.safe} />
              <Text style={[styles.intakeBannerText, { color: colors.safe }]}>
                {intakeBanner}
              </Text>
              <TouchableOpacity onPress={() => setIntakeBanner('')}>
                <Ionicons name="close" size={15} color={colors.safe} />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Input Card */}
          <View
            style={[
              styles.inputCard,
              {
                backgroundColor: colors.surface,
                borderColor: errorMessage
                  ? colors.danger
                  : isFocused
                  ? colors.primary
                  : colors.border,
              },
            ]}
          >
            <View style={styles.inputHeader}>
              <View style={[styles.pill, { backgroundColor: colors.primarySoft }]}>
                <Ionicons
                  name={isLinkMode ? 'globe-outline' : 'chatbubble-ellipses-outline'}
                  size={14}
                  color={colors.primary}
                />
                <Text style={[styles.pillText, { color: colors.primary }]}>
                  {isLinkMode ? t('scan.modeLink') : t('scan.modeMessage')}
                </Text>
              </View>

              <View style={styles.toolbarActions}>
                <TouchableOpacity
                  onPress={() => {
                    const current = inputText.trim();
                    if (current) {
                      setSharedContext?.({
                        text: current,
                        mode: checkMode,
                        source: intakeSource || 'manual',
                      });
                    }
                    navigation.navigate('VoiceAssistant', {
                      prefillText: current,
                      mode: checkMode,
                    });
                  }}
                  style={[
                    styles.toolBtn,
                    { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
                  ]}
                >
                  <Ionicons name="mic-outline" size={14} color={colors.primary} />
                  <Text style={[styles.toolBtnText, { color: colors.primary }]}>
                    {t('voice.voiceShortcut')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handlePasteClipboard}
                  style={[
                    styles.toolBtn,
                    { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
                  ]}
                >
                  <Ionicons name="clipboard-outline" size={14} color={colors.primary} />
                  <Text style={[styles.toolBtnText, { color: colors.primary }]}>
                    {t('smart.checkClipboardBtn')}
                  </Text>
                </TouchableOpacity>

                {inputText ? (
                  <TouchableOpacity
                    onPress={() => {
                      setInputText('');
                      setErrorMessage('');
                      setIntakeBanner('');
                    }}
                    style={[
                      styles.toolBtn,
                      { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}44` },
                    ]}
                  >
                    <Ionicons name="close-circle-outline" size={14} color={colors.danger} />
                    <Text style={[styles.toolBtnText, { color: colors.danger }]}>
                      {t('common.clear')}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>

            <TextInput
              ref={inputRef}
              value={inputText}
              onChangeText={(val) => {
                setInputText(val);
                if (errorMessage) setErrorMessage('');
              }}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={placeholderText}
              placeholderTextColor={colors.textMuted}
              multiline={!isLinkMode}
              autoCapitalize="none"
              autoCorrect={!isLinkMode}
              textAlignVertical="top"
              style={[
                styles.textInput,
                { color: colors.text },
                isLinkMode && styles.singleLineInput,
              ]}
            />

            <View style={[styles.inputFooter, { borderTopColor: colors.border }]}>
              <Text style={[styles.caption, { color: colors.textMuted }]}>
                {inputText.trim().length} characters
              </Text>
              <TouchableOpacity onPress={handleQrNotice}>
                <Text style={[styles.captionLink, { color: colors.primary }]}>
                  Have a QR code?
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {errorMessage ? (
            <View
              style={[
                styles.errorBanner,
                { backgroundColor: colors.dangerBg, borderColor: colors.danger },
              ]}
            >
              <Ionicons name="alert-circle" size={16} color={colors.danger} />
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {errorMessage}
              </Text>
            </View>
          ) : null}

          <View style={styles.ctaWrap}>
            <PrimaryButton
              title={isLinkMode ? t('scan.analyzeLink') : t('scan.analyzeMessage')}
              icon="shield-outline"
              onPress={handleAnalyzePress}
            />
          </View>

          {/* Example Test Cases */}
          <Text style={[styles.examplesHeading, { color: colors.text }]}>
            {t('scan.examplesHeading')}
          </Text>
          <View style={styles.examplesWrap}>
            {examples.map((sample) => (
              <TouchableOpacity
                key={sample.label}
                onPress={() => {
                  setInputText(sample.text);
                  setErrorMessage('');
                }}
                style={[
                  styles.exampleChip,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Ionicons name="flash-outline" size={13} color={colors.primary} />
                <Text style={[styles.exampleText, { color: colors.textSecondary }]}>
                  {sample.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View
            style={[
              styles.noteBox,
              { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}44` },
            ]}
          >
            <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
            <Text style={[styles.noteText, { color: colors.textSecondary }]}>
              {t('scan.disclaimerNote')}
            </Text>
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
  modeTabs: {
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 4,
    marginBottom: SPACING.md,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.sm,
  },
  modeTabText: {
    fontSize: 13.5,
    fontWeight: '700',
    marginLeft: 6,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 4,
  },
  subtext: {
    fontSize: 13.5,
    lineHeight: 20,
    marginBottom: SPACING.md,
  },
  inputCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.md,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  toolbarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  toolBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    marginLeft: 4,
  },
  textInput: {
    minHeight: 158,
    maxHeight: 240,
    fontSize: 15,
    lineHeight: 22,
  },
  singleLineInput: {
    minHeight: 78,
  },
  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
  },
  caption: {
    fontSize: 12,
  },
  captionLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 3,
    marginTop: SPACING.sm,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 6,
    flex: 1,
  },
  ctaWrap: {
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  examplesHeading: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: SPACING.xs + 2,
  },
  examplesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: SPACING.md,
  },
  exampleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  exampleText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 5,
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  noteText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 12.5,
    lineHeight: 18,
  },
  intakeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 3,
    marginBottom: SPACING.sm + 2,
    gap: 8,
  },
  intakeBannerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
  },
});
