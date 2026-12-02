import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import PrimaryButton from '../components/PrimaryButton';
import { useApp } from '../context/AppContext';
import { getAutoSmsEligibility } from '../services/smsMonitor';
import { RADIUS, SPACING } from '../constants/theme';

const FAQS = [
  {
    q: 'Does "No Red Flags Found" mean a message is 100% safe?',
    a: 'No. ScamCheck uses preliminary pattern-based rules. Clever or brand-new scams may not match existing rules, so always verify unknown requests independently.',
  },
  {
    q: 'Does ScamCheck open suspicious links?',
    a: 'Never. URL inspection only reads the text structure of the link locally and does not open or download anything.',
  },
  {
    q: 'How do I connect Expo Go on my phone to the Node.js backend?',
    a: 'Connect your phone and laptop to the same Wi-Fi, run "npm start" in the backend folder, find your PC IPv4 address using "ipconfig", and enter http://<YOUR-IP>:5000 in Settings → Backend Server URL.',
  },
  {
    q: 'What happens if the backend server is offline?',
    a: 'ScamCheck automatically falls back to its built-in on-device analyzer so scanning and local AsyncStorage history continue working without interruption.',
  },
];

export default function HelpSupportScreen({ navigation }) {
  const { colors, t } = useApp();
  const [openIndex, setOpenIndex] = useState(0);
  const [showSmsPlan, setShowSmsPlan] = useState(false);
  const smsEligibility = getAutoSmsEligibility();

  return (
    <ScreenContainer>
      <AppHeader title={t('helpScreen.title')} subtitle={t('helpScreen.subtitle')} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('helpScreen.faqTitle')}
        </Text>

        {FAQS.map((item, idx) => {
          const open = openIndex === idx;
          return (
            <TouchableOpacity
              key={item.q}
              activeOpacity={0.82}
              onPress={() => setOpenIndex(open ? -1 : idx)}
              style={[
                styles.faqCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.qRow}>
                <Text style={[styles.qText, { color: colors.text }]}>{item.q}</Text>
                <Ionicons
                  name={open ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.primary}
                />
              </View>
              {open ? (
                <Text style={[styles.aText, { color: colors.textSecondary }]}>
                  {item.a}
                </Text>
              ) : null}
            </TouchableOpacity>
          );
        })}

        {/* Future-Compatible Automatic SMS Detection Policy Card */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: SPACING.md }]}>
          {t('helpScreen.smsStatusTitle')}
        </Text>
        <View
          style={[
            styles.faqCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.smsBadgeRow}>
            <View style={[styles.smsBadge, { backgroundColor: colors.warningBg }]}>
              <Text style={[styles.smsBadgeText, { color: colors.warning }]}>
                {smsEligibility.statusLabel}
              </Text>
            </View>
          </View>
          <Text style={[styles.aText, { color: colors.textSecondary, marginTop: SPACING.xs }]}>
            ScamCheck does not request READ_SMS or RECEIVE_SMS permissions today. Manual scanning via Scan Message works safely without invasive permissions.
          </Text>
          <TouchableOpacity
            onPress={() => setShowSmsPlan((prev) => !prev)}
            style={styles.planToggle}
          >
            <Text style={[styles.planToggleText, { color: colors.primary }]}>
              {showSmsPlan
                ? 'Hide Android & Google Play Requirements'
                : 'View Android & Google Play Future Plan'}
            </Text>
            <Ionicons
              name={showSmsPlan ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.primary}
            />
          </TouchableOpacity>

          {showSmsPlan ? (
            <View style={[styles.planBox, { borderTopColor: colors.border }]}>
              <Text style={[styles.planHeading, { color: colors.text }]}>
                Why Automatic SMS Scanning Is Disabled Here:
              </Text>
              {smsEligibility.reasons.map((reason) => (
                <Text key={reason} style={[styles.planBullet, { color: colors.textSecondary }]}>
                  • {reason}
                </Text>
              ))}
              <Text style={[styles.planHeading, { color: colors.text, marginTop: SPACING.sm }]}>
                Future Compliant Implementation Steps:
              </Text>
              {smsEligibility.prerequisitesForFutureRelease.map((step) => (
                <Text key={step} style={[styles.planBullet, { color: colors.textSecondary }]}>
                  • {step}
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.ctaWrap}>
          <PrimaryButton
            title={t('helpScreen.sendFeedbackBtn')}
            icon="chatbubble-outline"
            onPress={() => navigation.navigate('Feedback')}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  faqCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  qRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    paddingRight: SPACING.sm,
  },
  aText: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: SPACING.sm,
  },
  ctaWrap: {
    marginTop: SPACING.md,
  },
  smsBadgeRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  smsBadge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  smsBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  planToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.xs,
  },
  planToggleText: {
    fontSize: 13,
    fontWeight: '700',
  },
  planBox: {
    borderTopWidth: 1,
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
  },
  planHeading: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  planBullet: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 4,
  },
});
