import React, { useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import { SAFETY_GUIDES } from '../data/safetyGuides';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const EMERGENCY_CHECKLIST = [
  {
    id: 'stop',
    title: 'Stop all communication immediately',
    detail: 'Do not reply, share OTPs, or install remote-access apps (AnyDesk / TeamViewer).',
  },
  {
    id: 'bank',
    title: 'Contact your bank / UPI app',
    detail: 'Freeze your card, netbanking, or UPI access via the official helpline on your card/app.',
  },
  {
    id: 'portal',
    title: 'Dial 1930 & report on cybercrime.gov.in',
    detail: 'Fast reporting during the Golden Hour increases the chance of blocking stolen funds.',
  },
  {
    id: 'chakshu',
    title: 'Report scam calls/SMS with no loss on Chakshu',
    detail: 'Use Sanchar Saathi (sancharsaathi.gov.in) to report suspected fraud communications.',
  },
  {
    id: 'evidence',
    title: 'Preserve screenshots & UTR / reference IDs',
    detail: 'Keep message screenshots, caller numbers, URLs, and bank transaction statements.',
  },
];

export default function SafetyCenterScreen({ navigation }) {
  const { colors, t } = useApp();
  const [checkedIds, setCheckedIds] = useState([]);
  const [expandedGuideId, setExpandedGuideId] = useState('upi');

  function toggleStep(id) {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  return (
    <ScreenContainer>
      <AppHeader
        title={t('safety.title')}
        subtitle={t('safety.subtitle')}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Verified Indian Cybercrime Reporting Guidance */}
        <View
          style={[
            styles.alertBanner,
            { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` },
          ]}
        >
          <Ionicons name="call-outline" size={26} color={colors.danger} />
          <View style={styles.alertBody}>
            <Text style={[styles.alertTitle, { color: colors.danger }]}>
              {t('safety.emergencyTitle')}
            </Text>
            <Text style={[styles.alertSub, { color: colors.text }]}>
              {t('safety.emergencyBody')}
            </Text>

            <View style={styles.alertActions}>
              <TouchableOpacity
                onPress={() => Linking.openURL('tel:1930')}
                style={[styles.helplineBtn, { backgroundColor: colors.danger }]}
              >
                <Text style={styles.helplineBtnText}>{t('safety.dial1930')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => Linking.openURL('https://www.cybercrime.gov.in')}
                style={[
                  styles.portalBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.portalBtnText, { color: colors.text }]}>
                  {t('safety.cyberPortal')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => Linking.openURL('https://sancharsaathi.gov.in')}
                style={[
                  styles.portalBtn,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                <Text style={[styles.portalBtnText, { color: colors.primary }]}>
                  {t('safety.chakshuBtn')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Emergency Reference Summary Card */}
        <View
          style={[
            styles.infoCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.infoHeading, { color: colors.text }]}>
            Official India Reporting Channels
          </Text>
          <Text style={[styles.infoLine, { color: colors.textSecondary }]}>
            • <Text style={{ fontWeight: '700', color: colors.text }}>Money Debited / Financial Fraud:</Text> Call <Text style={{ fontWeight: '700', color: colors.danger }}>1930</Text> (24x7) and file at <Text style={{ fontWeight: '700', color: colors.primary }}>cybercrime.gov.in</Text>.
          </Text>
          <Text style={[styles.infoLine, { color: colors.textSecondary }]}>
            • <Text style={{ fontWeight: '700', color: colors.text }}>Suspicious Call / SMS / WhatsApp (No Loss):</Text> Report via <Text style={{ fontWeight: '700', color: colors.primary }}>Sanchar Saathi — Chakshu</Text> (sancharsaathi.gov.in).
          </Text>
          <Text style={[styles.infoLine, { color: colors.textSecondary }]}>
            • <Text style={{ fontWeight: '700', color: colors.text }}>Immediate Physical Emergency:</Text> Dial <Text style={{ fontWeight: '700', color: colors.text }}>112</Text>.
          </Text>
        </View>

        {/* Interactive Checklist */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('safety.checklistTitle')} ({checkedIds.length}/{EMERGENCY_CHECKLIST.length})
        </Text>

        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {EMERGENCY_CHECKLIST.map((step, idx) => {
            const done = checkedIds.includes(step.id);
            return (
              <TouchableOpacity
                key={step.id}
                onPress={() => toggleStep(step.id)}
                style={[
                  styles.stepRow,
                  idx < EMERGENCY_CHECKLIST.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={done ? 'checkbox' : 'square-outline'}
                  size={22}
                  color={done ? colors.safe : colors.primary}
                />
                <View style={styles.stepContent}>
                  <Text
                    style={[
                      styles.stepTitle,
                      { color: colors.text },
                      done && styles.stepDone,
                    ]}
                  >
                    {step.title}
                  </Text>
                  <Text style={[styles.stepDetail, { color: colors.textSecondary }]}>
                    {step.detail}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 10 Detailed Scam Guides */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t('safety.guidesTitle')}
        </Text>

        {SAFETY_GUIDES.map((guide) => {
          const isOpen = expandedGuideId === guide.id;
          const accent = colors[guide.colorKey];

          return (
            <View
              key={guide.id}
              style={[
                styles.guideCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setExpandedGuideId(isOpen ? null : guide.id)}
                style={styles.guideHeader}
              >
                <View style={[styles.guideIcon, { backgroundColor: `${accent}20` }]}>
                  <Ionicons name={guide.icon} size={20} color={accent} />
                </View>
                <View style={styles.guideTitleWrap}>
                  <Text style={[styles.guideTitle, { color: colors.text }]}>
                    {guide.title}
                  </Text>
                  <Text
                    style={[styles.guidePreview, { color: colors.textSecondary }]}
                    numberOfLines={isOpen ? 3 : 1}
                  >
                    {guide.whatIsIt}
                  </Text>
                </View>
                <Ionicons
                  name={isOpen ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>

              {isOpen ? (
                <View style={[styles.guideBody, { borderTopColor: colors.border }]}>
                  <Text style={[styles.subHeading, { color: colors.primary }]}>
                    {t('safety.whatIsIt')}
                  </Text>
                  <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                    {guide.whatIsIt}
                  </Text>

                  <Text style={[styles.subHeading, { color: colors.primary }]}>
                    {t('safety.howItWorks')}
                  </Text>
                  <Text style={[styles.bodyText, { color: colors.textSecondary }]}>
                    {guide.howItWorks}
                  </Text>

                  <Text style={[styles.subHeading, { color: colors.warning }]}>
                    {t('safety.warningSigns')}
                  </Text>
                  {guide.warningSigns.map((line) => (
                    <Text key={line} style={[styles.bulletLine, { color: colors.textSecondary }]}>
                      • {line}
                    </Text>
                  ))}

                  <Text style={[styles.subHeading, { color: colors.safe }]}>
                    {t('safety.howToStaySafe')}
                  </Text>
                  {guide.howToStaySafe.map((line) => (
                    <Text key={line} style={[styles.bulletLine, { color: colors.textSecondary }]}>
                      • {line}
                    </Text>
                  ))}

                  <Text style={[styles.subHeading, { color: colors.danger }]}>
                    {t('safety.ifVictim')}
                  </Text>
                  {guide.ifVictim.map((line) => (
                    <Text key={line} style={[styles.bulletLine, { color: colors.textSecondary }]}>
                      • {line}
                    </Text>
                  ))}
                </View>
              ) : null}
            </View>
          );
        })}

        {/* Quick Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity
            onPress={() => navigation.navigate('ScanMessage')}
            style={[
              styles.actionBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="shield-outline" size={20} color={colors.primary} />
            <Text style={[styles.actionText, { color: colors.text }]}>
              {t('nav.scanMessage')}
            </Text>
          </TouchableOpacity>
          <View style={{ width: SPACING.sm }} />
          <TouchableOpacity
            onPress={() => navigation.navigate('ReportScam')}
            style={[
              styles.actionBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons name="flag-outline" size={20} color={colors.danger} />
            <Text style={[styles.actionText, { color: colors.text }]}>
              {t('nav.reportScam')}
            </Text>
          </TouchableOpacity>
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
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  alertBody: {
    flex: 1,
    marginLeft: SPACING.sm + 2,
  },
  alertTitle: {
    fontSize: 15.5,
    fontWeight: '800',
    marginBottom: 4,
  },
  alertSub: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: SPACING.sm + 2,
  },
  alertActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  helplineBtn: {
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  helplineBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  portalBtn: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  portalBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  infoCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
  },
  infoHeading: {
    fontSize: 14.5,
    fontWeight: '700',
    marginBottom: 6,
  },
  infoLine: {
    fontSize: 12.5,
    lineHeight: 19,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: SPACING.sm,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.lg,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: SPACING.md,
  },
  stepContent: {
    flex: 1,
    marginLeft: SPACING.sm + 2,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  stepDone: {
    textDecorationLine: 'line-through',
    opacity: 0.65,
  },
  stepDetail: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  guideCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  guideHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  guideIcon: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  guideTitleWrap: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  guideTitle: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  guidePreview: {
    fontSize: 12,
    marginTop: 2,
  },
  guideBody: {
    marginTop: SPACING.md,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
  },
  subHeading: {
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: SPACING.sm,
    marginBottom: 3,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 19,
  },
  bulletLine: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    marginTop: SPACING.sm,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: 14,
  },
  actionText: {
    fontSize: 13.5,
    fontWeight: '700',
    marginLeft: 8,
  },
});
