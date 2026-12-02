import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MainLayout from '../layouts/MainLayout';
import SectionCard from '../components/SectionCard';
import StatusBanner from '../components/StatusBanner';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const SAFETY_TIP_CATEGORIES = [
  {
    id: 'upi',
    icon: 'qr-code-outline',
    colorKey: 'danger',
    titleKey: 'safetyTips.catUpiTitle',
    subKey: 'safetyTips.catUpiSub',
    bulletKeys: [
      'safetyTips.catUpiB1',
      'safetyTips.catUpiB2',
      'safetyTips.catUpiB3',
      'safetyTips.catUpiB4',
    ],
  },
  {
    id: 'banking',
    icon: 'business-outline',
    colorKey: 'warning',
    titleKey: 'safetyTips.catBankTitle',
    subKey: 'safetyTips.catBankSub',
    bulletKeys: [
      'safetyTips.catBankB1',
      'safetyTips.catBankB2',
      'safetyTips.catBankB3',
      'safetyTips.catBankB4',
    ],
  },
  {
    id: 'whatsappSms',
    icon: 'chatbubbles-outline',
    colorKey: 'primary',
    titleKey: 'safetyTips.catWaTitle',
    subKey: 'safetyTips.catWaSub',
    bulletKeys: [
      'safetyTips.catWaB1',
      'safetyTips.catWaB2',
      'safetyTips.catWaB3',
      'safetyTips.catWaB4',
    ],
  },
  {
    id: 'jobLottery',
    icon: 'briefcase-outline',
    colorKey: 'warning',
    titleKey: 'safetyTips.catJobTitle',
    subKey: 'safetyTips.catJobSub',
    bulletKeys: [
      'safetyTips.catJobB1',
      'safetyTips.catJobB2',
      'safetyTips.catJobB3',
      'safetyTips.catJobB4',
    ],
  },
  {
    id: 'phishing',
    icon: 'link-outline',
    colorKey: 'accent',
    titleKey: 'safetyTips.catPhishTitle',
    subKey: 'safetyTips.catPhishSub',
    bulletKeys: [
      'safetyTips.catPhishB1',
      'safetyTips.catPhishB2',
      'safetyTips.catPhishB3',
      'safetyTips.catPhishB4',
    ],
  },
  {
    id: 'otpPrivacy',
    icon: 'key-outline',
    colorKey: 'danger',
    titleKey: 'safetyTips.catOtpTitle',
    subKey: 'safetyTips.catOtpSub',
    bulletKeys: [
      'safetyTips.catOtpB1',
      'safetyTips.catOtpB2',
      'safetyTips.catOtpB3',
      'safetyTips.catOtpB4',
    ],
  },
  {
    id: 'ifScammed',
    icon: 'shield-checkmark-outline',
    colorKey: 'safe',
    titleKey: 'safetyTips.catVictimTitle',
    subKey: 'safetyTips.catVictimSub',
    bulletKeys: [
      'safetyTips.catVictimB1',
      'safetyTips.catVictimB2',
      'safetyTips.catVictimB3',
      'safetyTips.catVictimB4',
    ],
  },
];

export default function SafetyTipsScreen({ navigation }) {
  const { colors, t } = useApp();
  const [expandedId, setExpandedId] = useState('upi');

  function toggleCategory(id) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  return (
    <MainLayout
      title={t('safetyTips.title')}
      subtitle={t('safetyTips.subtitle')}
      scrollable
    >
      {/* Clear Important Safety Warning Reminder */}
      <SectionCard
        backgroundColor={colors.warningBg}
        borderColor={`${colors.warning}66`}
        style={styles.warningCard}
      >
        <View style={styles.warningHeader}>
          <Ionicons name="warning-outline" size={20} color={colors.warning} />
          <Text style={[styles.warningTitle, { color: colors.warning }]}>
            {t('safetyTips.warningTitle')}
          </Text>
        </View>
        <Text style={[styles.warningBody, { color: colors.text }]}>
          {t('safetyTips.warningBody')}
        </Text>
      </SectionCard>

      <StatusBanner
        variant="info"
        icon="hand-left-outline"
        message={t('safetyTips.tapHint')}
      />

      {/* 7 Interactive Safety Tip Categories */}
      {SAFETY_TIP_CATEGORIES.map((category, index) => {
        const isOpen = expandedId === category.id;
        const accent = colors[category.colorKey] || colors.primary;

        return (
          <TouchableOpacity
            key={category.id}
            activeOpacity={0.85}
            onPress={() => toggleCategory(category.id)}
            style={[
              styles.catCard,
              {
                backgroundColor: colors.surface,
                borderColor: isOpen ? `${accent}88` : colors.border,
              },
            ]}
          >
            <View style={styles.catTop}>
              <View style={[styles.catIconBox, { backgroundColor: `${accent}20` }]}>
                <Ionicons name={category.icon} size={22} color={accent} />
              </View>
              <View style={styles.catTextGroup}>
                <Text style={[styles.catTitle, { color: colors.text }]}>
                  {index + 1}. {t(category.titleKey)}
                </Text>
                <Text style={[styles.catSub, { color: colors.textSecondary }]}>
                  {t(category.subKey)}
                </Text>
              </View>
              <Ionicons
                name={isOpen ? 'chevron-up' : 'chevron-down'}
                size={19}
                color={isOpen ? accent : colors.textMuted}
              />
            </View>

            {isOpen ? (
              <View style={[styles.bulletsBox, { borderTopColor: colors.border }]}>
                {category.bulletKeys.map((bulletKey) => (
                  <View key={bulletKey} style={styles.bulletRow}>
                    <View style={[styles.bulletDot, { backgroundColor: accent }]} />
                    <Text style={[styles.bulletText, { color: colors.textSecondary }]}>
                      {t(bulletKey)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </TouchableOpacity>
        );
      })}

      {/* Quick Shortcuts to Scan & Emergency Safety Center */}
      <View style={styles.quickFooterRow}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('ScanMessage')}
          style={[
            styles.footerBtn,
            { backgroundColor: colors.primarySoft, borderColor: `${colors.primary}55` },
          ]}
        >
          <Ionicons name="scan-outline" size={17} color={colors.primary} />
          <Text style={[styles.footerBtnText, { color: colors.primary }]} numberOfLines={1}>
            {t('safetyTips.scanNowBtn')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('SafetyCenter')}
          style={[
            styles.footerBtn,
            { backgroundColor: colors.dangerBg, borderColor: `${colors.danger}55` },
          ]}
        >
          <Ionicons name="call-outline" size={17} color={colors.danger} />
          <Text style={[styles.footerBtnText, { color: colors.danger }]} numberOfLines={1}>
            {t('safetyTips.openEmergencyBtn')}
          </Text>
        </TouchableOpacity>
      </View>
    </MainLayout>
  );
}

const styles = StyleSheet.create({
  warningCard: {
    marginBottom: SPACING.sm + 2,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginBottom: 5,
  },
  warningTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  warningBody: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500',
  },
  catCard: {
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 2,
  },
  catTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catIconBox: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  catTextGroup: {
    flex: 1,
    paddingRight: SPACING.xs,
  },
  catTitle: {
    fontSize: 14.5,
    fontWeight: '800',
  },
  catSub: {
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  bulletsBox: {
    borderTopWidth: 1,
    marginTop: SPACING.sm + 2,
    paddingTop: SPACING.sm + 2,
    gap: 8,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bulletDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 6,
    marginRight: 9,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  quickFooterRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: SPACING.xs,
  },
  footerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 6,
  },
  footerBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    flexShrink: 1,
  },
});
