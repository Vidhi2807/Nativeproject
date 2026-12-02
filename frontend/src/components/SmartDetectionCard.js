import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { getShareRuntimeSupport } from '../services/shareRuntime';
import { RADIUS, SPACING } from '../constants/theme';
import SectionCard from './SectionCard';

/**
 * Reusable Dashboard card for Smart Scam Detection:
 * tap-only Check Clipboard + Share to ScamCheck instructions & runtime status.
 */
export default function SmartDetectionCard({ onCheckClipboard }) {
  const { colors, t } = useApp();
  const shareSupport = getShareRuntimeSupport();

  return (
    <SectionCard style={styles.card}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onCheckClipboard}
        style={[
          styles.clipboardBtn,
          {
            backgroundColor: colors.primarySoft,
            borderColor: `${colors.primary}66`,
          },
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: colors.primary }]}>
          <Ionicons name="clipboard-outline" size={20} color="#FFFFFF" />
        </View>
        <View style={styles.btnBody}>
          <Text style={[styles.btnTitle, { color: colors.text }]}>
            {t('smart.checkClipboardBtn')}
          </Text>
          <Text style={[styles.btnSub, { color: colors.textSecondary }]}>
            {t('smart.checkClipboardSub')}
          </Text>
        </View>
        <Ionicons name="arrow-forward" size={18} color={colors.primary} />
      </TouchableOpacity>

      <View
        style={[
          styles.shareBox,
          { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
        ]}
      >
        <View style={styles.shareTop}>
          <View style={styles.shareTitleRow}>
            <Ionicons name="share-social-outline" size={17} color={colors.accent} />
            <Text style={[styles.shareTitle, { color: colors.text }]}>
              {t('smart.shareTitle')}
            </Text>
          </View>
          <View
            style={[
              styles.badge,
              {
                backgroundColor: shareSupport.nativeShareSupported
                  ? colors.safeBg
                  : colors.warningBg,
              },
            ]}
          >
            <Text
              style={[
                styles.badgeText,
                {
                  color: shareSupport.nativeShareSupported
                    ? colors.safe
                    : colors.warning,
                },
              ]}
            >
              {shareSupport.nativeShareSupported
                ? t('smart.shareStatusNative')
                : t('smart.shareStatusDevBuild')}
            </Text>
          </View>
        </View>
        <Text style={[styles.stepsText, { color: colors.textSecondary }]}>
          {t('smart.shareSteps')}
        </Text>
      </View>

      <View style={styles.privacyRow}>
        <Ionicons name="lock-closed-outline" size={13} color={colors.textMuted} />
        <Text style={[styles.privacyText, { color: colors.textMuted }]}>
          {t('smart.privacyNote')}
        </Text>
      </View>
    </SectionCard>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: SPACING.sm + 2,
  },
  clipboardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 4,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm + 2,
  },
  btnBody: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  btnTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  btnSub: {
    fontSize: 12,
    marginTop: 1,
  },
  shareBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.sm + 2,
  },
  shareTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  shareTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  shareTitle: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  badge: {
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  stepsText: {
    fontSize: 12,
    lineHeight: 18,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  privacyText: {
    fontSize: 11.5,
    flex: 1,
  },
});
