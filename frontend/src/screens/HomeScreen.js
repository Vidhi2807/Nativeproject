import React, { useRef, useState } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import PrimaryButton from '../components/PrimaryButton';
import QuickActionCard from '../components/QuickActionCard';
import { isValidLinkInput } from '../utils/scamAnalyzer';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const SAFETY_TIPS = [
  {
    icon: 'key-outline',
    color: COLORS.danger,
    title: 'Guard OTPs & PINs',
    text: 'Banks and UPI apps never ask for your OTP, CVV, or PIN via SMS or WhatsApp.',
  },
  {
    icon: 'link-outline',
    color: COLORS.warning,
    title: 'Inspect Links First',
    text: 'Be cautious of shortened URLs or lookalike domains with extra words or typos.',
  },
  {
    icon: 'alarm-outline',
    color: COLORS.primary,
    title: 'Pause on Urgency',
    text: 'Scammers create fake deadlines like "account blocked in 2 hours" to make you rush.',
  },
];

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export default function HomeScreen({ navigation }) {
  const [inputText, setInputText] = useState('');
  const [checkMode, setCheckMode] = useState('message'); // 'message' | 'link'
  const [isFocused, setIsFocused] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const inputRef = useRef(null);

  const placeholderText =
    checkMode === 'link'
      ? 'Paste a suspicious link here (e.g. https://bit.ly/free-prize)...'
      : 'Paste a suspicious SMS, WhatsApp message, or payment request here...';

  function handleSelectMode(mode) {
    setCheckMode(mode);
    setErrorMessage('');
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }

  function handleScanQrPress() {
    Alert.alert(
      'QR Scanner Coming Soon',
      'QR camera scanning will be added in a later update. For now, you can copy any link from a QR code and paste it above to check it.'
    );
  }

  function handleAnalyzePress() {
    const trimmed = inputText.trim();
    if (!trimmed) {
      setErrorMessage('Please paste a message or link before analyzing.');
      return;
    }

    if (checkMode === 'link' && !isValidLinkInput(trimmed)) {
      if (/\s/.test(trimmed)) {
        setErrorMessage(
          'That looks like a full message. Switch to "Check a Message" or paste a single link.'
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

  function handleFillSample() {
    setCheckMode('message');
    setErrorMessage('');
    setInputText(
      'URGENT: Your bank account will be blocked in 2 hours! Verify KYC now and share OTP at http://bit.ly/bank-kyc-help'
    );
  }

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Brand Bar */}
          <View style={styles.headerRow}>
            <View style={styles.brandGroup}>
              <View style={styles.brandIcon}>
                <Ionicons name="shield-checkmark" size={20} color={COLORS.primary} />
              </View>
              <View>
                <Text style={styles.greetingText}>{getGreeting()}</Text>
                <Text style={styles.brandSubtitle}>ScamCheck Protection</Text>
              </View>
            </View>

            <View style={styles.statusPill}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Active</Text>
            </View>
          </View>

          {/* Hero Heading & Intro */}
          <View style={styles.heroBlock}>
            <Text style={TYPOGRAPHY.hero}>Check Before You Trust.</Text>
            <Text style={[TYPOGRAPHY.body, styles.heroDescription]}>
              Paste any suspicious SMS, WhatsApp text, payment request, or URL to spot common scam red flags.
            </Text>
          </View>

          {/* Main Input Card */}
          <View
            style={[
              styles.inputCard,
              isFocused && styles.inputCardFocused,
              errorMessage ? styles.inputCardError : null,
            ]}
          >
            <View style={styles.inputHeader}>
              <View style={styles.modePill}>
                <Ionicons
                  name={checkMode === 'link' ? 'globe-outline' : 'chatbubble-ellipses-outline'}
                  size={14}
                  color={COLORS.primary}
                />
                <Text style={styles.modePillText}>
                  {checkMode === 'link' ? 'Link Check' : 'Message Check'}
                </Text>
              </View>

              <View style={styles.inputActions}>
                {!inputText ? (
                  <TouchableOpacity onPress={handleFillSample} style={styles.sampleBtn}>
                    <Text style={styles.sampleBtnText}>Try Sample</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => {
                      setInputText('');
                      setErrorMessage('');
                    }}
                    style={styles.clearBtn}
                  >
                    <Ionicons name="close-circle" size={16} color={COLORS.textMuted} />
                    <Text style={styles.clearBtnText}>Clear</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            <TextInput
              ref={inputRef}
              value={inputText}
              onChangeText={(text) => {
                setInputText(text);
                if (errorMessage) setErrorMessage('');
              }}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              placeholder={placeholderText}
              placeholderTextColor={COLORS.textMuted}
              multiline
              textAlignVertical="top"
              style={styles.textInput}
            />

            <View style={styles.inputFooter}>
              <Text style={TYPOGRAPHY.caption}>
                {inputText.trim().length} characters
              </Text>
              <Text style={TYPOGRAPHY.caption}>Rule-based preliminary check</Text>
            </View>
          </View>

          {errorMessage ? (
            <View style={styles.errorBanner}>
              <Ionicons name="alert-circle" size={16} color={COLORS.danger} />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          ) : null}

          {/* Primary CTA Button */}
          <View style={styles.ctaContainer}>
            <PrimaryButton
              title="Analyze Now"
              icon="shield-outline"
              onPress={handleAnalyzePress}
            />
          </View>

          {/* Quick Actions */}
          <View style={styles.sectionHeader}>
            <Text style={TYPOGRAPHY.subtitle}>Quick Actions</Text>
          </View>
          <View style={styles.quickRow}>
            <QuickActionCard
              icon="chatbox-ellipses-outline"
              title="Check a Message"
              subtitle="SMS or WhatsApp text"
              accentColor={COLORS.primary}
              active={checkMode === 'message'}
              onPress={() => handleSelectMode('message')}
            />
            <View style={styles.quickGap} />
            <QuickActionCard
              icon="link-outline"
              title="Check a Link"
              subtitle="Inspect a website URL"
              accentColor={COLORS.accent}
              active={checkMode === 'link'}
              onPress={() => handleSelectMode('link')}
            />
            <View style={styles.quickGap} />
            <QuickActionCard
              icon="qr-code-outline"
              title="Scan QR"
              subtitle="Camera check"
              accentColor={COLORS.warning}
              badgeText="Soon"
              onPress={handleScanQrPress}
            />
          </View>

          {/* Safety Tips Section */}
          <View style={styles.sectionHeader}>
            <Text style={TYPOGRAPHY.subtitle}>Quick Safety Tips</Text>
          </View>
          <View style={styles.tipsCard}>
            {SAFETY_TIPS.map((tip, index) => (
              <View
                key={tip.title}
                style={[
                  styles.tipRow,
                  index < SAFETY_TIPS.length - 1 && styles.tipDivider,
                ]}
              >
                <View style={[styles.tipIcon, { backgroundColor: `${tip.color}20` }]}>
                  <Ionicons name={tip.icon} size={18} color={tip.color} />
                </View>
                <View style={styles.tipContent}>
                  <Text style={styles.tipTitle}>{tip.title}</Text>
                  <Text style={styles.tipText}>{tip.text}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xl,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  greetingText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
  },
  brandSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.safeBg,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: COLORS.safe,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.safe,
  },
  heroBlock: {
    marginBottom: SPACING.md,
  },
  heroDescription: {
    marginTop: 6,
  },
  inputCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.md,
  },
  inputCardFocused: {
    borderColor: COLORS.primary,
  },
  inputCardError: {
    borderColor: COLORS.danger,
  },
  inputHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  modePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: 5,
  },
  inputActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sampleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sampleBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  clearBtnText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginLeft: 4,
  },
  textInput: {
    minHeight: 126,
    maxHeight: 190,
    fontSize: 15,
    lineHeight: 22,
    color: COLORS.text,
  },
  inputFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs + 2,
    borderTopWidth: 1,
    borderTopColor: 'rgba(34, 53, 97, 0.65)',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    marginTop: SPACING.sm,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 6,
    flex: 1,
  },
  ctaContainer: {
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  sectionHeader: {
    marginBottom: SPACING.sm,
  },
  quickRow: {
    flexDirection: 'row',
    marginBottom: SPACING.lg,
  },
  quickGap: {
    width: SPACING.xs + 2,
  },
  tipsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: SPACING.sm + 2,
  },
  tipDivider: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(34, 53, 97, 0.65)',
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
    color: COLORS.text,
    marginBottom: 2,
  },
  tipText: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
});
