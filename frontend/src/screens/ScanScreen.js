import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import PrimaryButton from '../components/PrimaryButton';
import StatusBanner from '../components/StatusBanner';
import { isValidLinkInput } from '../utils/scamAnalyzer';
import { classifyInputContent } from '../services/shareIntake';
import { useApp } from '../context/AppContext';
import { useClipboardCheck } from '../hooks/useClipboardCheck';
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
  const { readAndClassifyClipboard } = useClipboardCheck();
  const routeMode = route?.params?.mode || initialMode;
  const prefillText = route?.params?.prefillText;
  const intakeSource = route?.params?.intakeSource;
  const intakeId = route?.params?.intakeId;

  const [checkMode, setCheckMode] = useState(routeMode);
  const [inputText, setInputText] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [intakeBanner, setIntakeBanner] = useState('');
  const inputRef = useRef(null);
  const lastIntakeIdRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      setIsSubmitting(false);
    }, [])
  );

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
    const classified = await readAndClassifyClipboard();
    if (!classified) return;
    setCheckMode(classified.mode);
    setInputText(classified.text);
    setErrorMessage('');
    setIntakeBanner(t('smart.bannerClipboard'));
  }

  function handleAnalyzePress() {
    if (isSubmitting) return;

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
    setIsSubmitting(true);
    navigation.navigate('Analysis', {
      text: trimmed,
      mode: checkMode,
    });
  }

  function handleOpenQrScanner() {
    navigation.navigate('QrScanner');
  }

  return (
    <MainLayout
      title={isLinkMode ? t('scan.titleLink') : t('scan.titleMessage')}
      subtitle={t('tagline')}
      scrollable
      keyboardAware
    >
      {/* Mode Switcher + Quick QR Launcher */}
      <View style={styles.modeBarRow}>
        <View
          style={[
            styles.modeTabs,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.85}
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
              numberOfLines={1}
            >
              {t('scan.tabMessage')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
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
              numberOfLines={1}
            >
              {t('scan.tabLink')}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={handleOpenQrScanner}
          style={[
            styles.qrModeBtn,
            { backgroundColor: colors.surface, borderColor: `${colors.primary}66` },
          ]}
          accessibilityLabel={t('scan.scanQrBtn')}
        >
          <Ionicons name="qr-code-outline" size={18} color={colors.primary} />
          <Text style={[styles.qrModeText, { color: colors.primary }]}>QR</Text>
        </TouchableOpacity>
      </View>

      {/* Hero Header Card */}
      <View
        style={[
          styles.heroBanner,
          { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
        ]}
      >
        <View style={[styles.heroIconWrap, { backgroundColor: colors.primarySoft }]}>
          <Ionicons
            name={isLinkMode ? 'globe-outline' : 'shield-checkmark-outline'}
            size={22}
            color={colors.primary}
          />
        </View>
        <View style={styles.heroTextCol}>
          <Text style={[styles.heading, { color: colors.text }]}>
            {isLinkMode ? t('scan.headingLink') : t('scan.headingMessage')}
          </Text>
          <Text style={[styles.subtext, { color: colors.textSecondary }]}>
            {isLinkMode ? t('scan.subLink') : t('scan.subMessage')}
          </Text>
        </View>
      </View>

      <StatusBanner
        variant="safe"
        message={intakeBanner}
        onDismiss={() => setIntakeBanner('')}
        style={styles.bannerGap}
      />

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
              size={13}
              color={colors.primary}
            />
            <Text style={[styles.pillText, { color: colors.primary }]} numberOfLines={1}>
              {isLinkMode ? t('scan.modeLink') : t('scan.modeMessage')}
            </Text>
          </View>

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
            <Ionicons name="mic-outline" size={13} color={colors.primary} />
            <Text style={[styles.toolBtnText, { color: colors.primary }]} numberOfLines={1}>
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
            <Ionicons name="clipboard-outline" size={13} color={colors.primary} />
            <Text style={[styles.toolBtnText, { color: colors.primary }]} numberOfLines={1}>
              {t('smart.checkClipboardBtn')}
            </Text>
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.inputInnerBox,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
          ]}
        >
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
        </View>

        <View style={[styles.inputFooter, { borderTopColor: colors.border }]}>
          <View style={styles.footerLeft}>
            <Text style={[styles.caption, { color: colors.textMuted }]}>
              {inputText.trim().length} {t('scan.charsUnit')}
            </Text>
            {inputText ? (
              <TouchableOpacity
                onPress={() => {
                  setInputText('');
                  setErrorMessage('');
                  setIntakeBanner('');
                }}
                style={[
                  styles.clearInlineBtn,
                  { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}44` },
                ]}
              >
                <Ionicons name="close-circle-outline" size={12} color={colors.danger} />
                <Text style={[styles.clearInlineText, { color: colors.danger }]}>
                  {t('common.clear')}
                </Text>
              </TouchableOpacity>
            ) : null}
          </View>
          <TouchableOpacity onPress={handleOpenQrScanner} style={styles.qrFooterLink}>
            <Ionicons name="qr-code-outline" size={14} color={colors.primary} />
            <Text style={[styles.captionLink, { color: colors.primary }]}>
              {t('scan.scanQrBtn')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <StatusBanner variant="danger" message={errorMessage} style={styles.bannerGapTop} />

      <View style={styles.ctaWrap}>
        <PrimaryButton
          title={
            isSubmitting
              ? t('account.pleaseWait')
              : isLinkMode
              ? t('scan.analyzeLink')
              : t('scan.analyzeMessage')
          }
          icon="shield-checkmark-outline"
          disabled={isSubmitting}
          onPress={handleAnalyzePress}
        />
      </View>

      {/* Example Test Cases */}
      <Text style={[styles.examplesHeading, { color: colors.text }]}>
        {t('scan.examplesHeading')}
      </Text>
      <View style={styles.examplesWrap}>
        {examples.map((sample) => {
          const isSelected = inputText.trim() === sample.text.trim();
          return (
            <TouchableOpacity
              key={sample.label}
              activeOpacity={0.85}
              onPress={() => {
                setInputText(sample.text);
                setErrorMessage('');
              }}
              style={[
                styles.exampleChip,
                {
                  backgroundColor: isSelected ? colors.primarySoft : colors.surface,
                  borderColor: isSelected ? colors.primary : colors.border,
                },
              ]}
            >
              <Ionicons name="flash-outline" size={13} color={colors.primary} />
              <Text
                style={[
                  styles.exampleText,
                  { color: isSelected ? colors.primary : colors.textSecondary },
                ]}
              >
                {sample.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <StatusBanner
        variant="info"
        icon="information-circle-outline"
        message={t('scan.disclaimerNote')}
      />
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  modeBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  modeTabs: {
    flex: 1,
    flexDirection: 'row',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: RADIUS.sm,
  },
  modeTabText: {
    fontSize: 13,
    fontWeight: '700',
    marginLeft: 6,
    flexShrink: 1,
  },
  qrModeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 13,
    gap: 5,
  },
  qrModeText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 4,
    marginBottom: SPACING.md,
    gap: SPACING.sm + 2,
  },
  heroIconWrap: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  heroTextCol: {
    flex: 1,
  },
  heading: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 3,
  },
  subtext: {
    fontSize: 13,
    lineHeight: 19,
  },
  bannerGap: {
    marginBottom: SPACING.sm + 2,
  },
  bannerGapTop: {
    marginTop: SPACING.sm + 2,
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
    gap: 6,
    marginBottom: SPACING.sm,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  pillText: {
    fontSize: 10.5,
    fontWeight: '700',
    marginLeft: 4,
    flexShrink: 1,
  },
  toolBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  toolBtnText: {
    fontSize: 10.5,
    fontWeight: '700',
    marginLeft: 3,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 3,
  },
  clearInlineText: {
    fontSize: 11,
    fontWeight: '700',
  },
  inputInnerBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 4,
    paddingVertical: SPACING.xs + 4,
  },
  textInput: {
    minHeight: 146,
    maxHeight: 230,
    fontSize: 15,
    lineHeight: 22,
  },
  singleLineInput: {
    minHeight: 74,
  },
  inputFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs + 4,
    borderTopWidth: 1,
  },
  caption: {
    fontSize: 12,
  },
  qrFooterLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  captionLink: {
    fontSize: 12.5,
    fontWeight: '700',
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
