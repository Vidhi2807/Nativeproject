import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import RiskMeter from '../components/RiskMeter';
import PrimaryButton from '../components/PrimaryButton';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const SEVERITY_CONFIG = {
  danger: {
    color: COLORS.danger,
    bg: COLORS.dangerBg,
    icon: 'alert-circle',
    border: 'rgba(239, 68, 68, 0.45)',
  },
  warning: {
    color: COLORS.warning,
    bg: COLORS.warningBg,
    icon: 'warning',
    border: 'rgba(245, 158, 11, 0.45)',
  },
  safe: {
    color: COLORS.safe,
    bg: COLORS.safeBg,
    icon: 'shield-checkmark',
    border: 'rgba(34, 197, 94, 0.45)',
  },
};

export default function ResultScreen({ route, navigation }) {
  const { analysis, inputText = '', source = 'local', fromHistory = false } =
    route.params || {};

  if (!analysis) {
    return (
      <ScreenContainer style={styles.emptyCenter}>
        <Ionicons name="document-text-outline" size={44} color={COLORS.textMuted} />
        <Text style={[TYPOGRAPHY.title, styles.emptyTitle]}>No Result Available</Text>
        <Text style={[TYPOGRAPHY.body, styles.emptyText]}>
          Run a message or link check from the Home tab to view a safety report.
        </Text>
        <TouchableOpacity style={styles.backFallbackBtn} onPress={() => navigation.goBack()}>
          <Text style={styles.backFallbackText}>Go Back</Text>
        </TouchableOpacity>
      </ScreenContainer>
    );
  }

  const theme = SEVERITY_CONFIG[analysis.severity] || SEVERITY_CONFIG.safe;
  const reasons = analysis.reasons || [];
  const patterns = analysis.detectedPatterns || [];
  const urlsFound = analysis.urlsFound || [];
  const nextSteps = analysis.nextSteps || [];

  function handlePrimaryDone() {
    if (fromHistory) {
      navigation.goBack();
    } else {
      navigation.popToTop();
    }
  }

  return (
    <ScreenContainer>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backIconBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analysis Report</Text>
        <View style={styles.sourceBadge}>
          <Text style={styles.sourceText}>
            {fromHistory ? 'Saved' : source === 'backend' ? 'API' : 'On-Device'}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Verdict Hero Card */}
        <View
          style={[
            styles.verdictCard,
            { borderColor: theme.border },
          ]}
        >
          <View style={styles.verdictHeader}>
            <View style={[styles.verdictIconBox, { backgroundColor: theme.bg }]}>
              <Ionicons name={theme.icon} size={32} color={theme.color} />
            </View>
            <View style={styles.verdictTextGroup}>
              <Text style={styles.verdictLabel}>Verdict</Text>
              <Text style={[styles.verdictTitle, { color: theme.color }]}>
                {analysis.verdict}
              </Text>
            </View>
          </View>

          <Text style={[TYPOGRAPHY.body, styles.summaryText]}>{analysis.summary}</Text>

          <RiskMeter score={analysis.score} color={theme.color} />
        </View>

        {/* Checked Content Preview */}
        {inputText ? (
          <View style={styles.sectionCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="document-text-outline" size={18} color={COLORS.primary} />
              <Text style={styles.cardTitle}>Checked Content</Text>
            </View>
            <View style={styles.messageBox}>
              <Text style={styles.messagePreview} numberOfLines={5}>
                {inputText}
              </Text>
            </View>
          </View>
        ) : null}

        {/* Reasons Behind Result */}
        <View style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="list-outline" size={18} color={theme.color} />
            <Text style={styles.cardTitle}>Reasons Behind This Result</Text>
          </View>

          {reasons.length > 0 ? (
            reasons.map((reason, index) => (
              <View key={`${reason}-${index}`} style={styles.bulletRow}>
                <Ionicons
                  name="alert-circle-outline"
                  size={17}
                  color={theme.color}
                  style={styles.bulletIcon}
                />
                <Text style={styles.bulletText}>{reason}</Text>
              </View>
            ))
          ) : (
            <View style={styles.bulletRow}>
              <Ionicons
                name="checkmark-circle-outline"
                size={17}
                color={COLORS.safe}
                style={styles.bulletIcon}
              />
              <Text style={styles.bulletText}>
                No common scam keywords or high-risk URL patterns were triggered by our preliminary rules.
              </Text>
            </View>
          )}
        </View>

        {/* Detected Patterns & URLs */}
        {patterns.length > 0 || urlsFound.length > 0 ? (
          <View style={styles.sectionCard}>
            <View style={styles.cardHeader}>
              <Ionicons name="search-outline" size={18} color={COLORS.warning} />
              <Text style={styles.cardTitle}>Detected Signals & Links</Text>
            </View>

            {patterns.length > 0 ? (
              <View style={styles.chipsWrap}>
                {patterns.map((pattern, index) => (
                  <View
                    key={`${pattern}-${index}`}
                    style={[styles.patternChip, { backgroundColor: theme.bg, borderColor: theme.border }]}
                  >
                    <Text style={[styles.patternText, { color: theme.color }]}>
                      {pattern}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}

            {urlsFound.length > 0 ? (
              <View style={styles.urlsBlock}>
                <Text style={styles.subLabel}>Extracted URLs</Text>
                {urlsFound.map((url) => (
                  <View key={url} style={styles.urlRow}>
                    <Ionicons name="link-outline" size={15} color={COLORS.primary} />
                    <Text style={styles.urlText} numberOfLines={2}>
                      {url}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}

        {/* Recommended Next Steps */}
        <View style={styles.sectionCard}>
          <View style={styles.cardHeader}>
            <Ionicons name="checkmark-done-circle-outline" size={18} color={COLORS.primary} />
            <Text style={styles.cardTitle}>Recommended Next Steps</Text>
          </View>

          {nextSteps.map((step, index) => (
            <View key={step} style={styles.stepRow}>
              <View style={styles.stepBadge}>
                <Text style={styles.stepNumber}>{index + 1}</Text>
              </View>
              <Text style={styles.bulletText}>{step}</Text>
            </View>
          ))}
        </View>

        {/* Educational Rule Limitation Disclaimer */}
        <View style={styles.disclaimerBox}>
          <Ionicons name="information-circle-outline" size={20} color={COLORS.primary} />
          <Text style={styles.disclaimerText}>
            {analysis.disclaimer ||
              'Preliminary educational check only. Rule-based detection cannot guarantee that a message or link is 100% safe.'}
          </Text>
        </View>

        {/* Action Button */}
        <View style={styles.footerAction}>
          <PrimaryButton
            title={fromHistory ? 'Back to History' : 'Check Another Message'}
            icon={fromHistory ? 'arrow-back-outline' : 'refresh-outline'}
            onPress={handlePrimaryDone}
          />
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  emptyCenter: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    marginTop: SPACING.sm,
  },
  emptyText: {
    marginTop: 6,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  backFallbackBtn: {
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
  },
  backFallbackText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
  },
  backIconBtn: {
    width: 38,
    height: 38,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },
  sourceBadge: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sourceText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  verdictCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  verdictHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
  },
  verdictIconBox: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  verdictTextGroup: {
    flex: 1,
  },
  verdictLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.7,
  },
  verdictTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  summaryText: {
    color: COLORS.textSecondary,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginLeft: 8,
  },
  messageBox: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: SPACING.sm + 2,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messagePreview: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.xs + 4,
  },
  bulletIcon: {
    marginTop: 2,
    marginRight: SPACING.sm,
  },
  bulletText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  patternChip: {
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  patternText: {
    fontSize: 12,
    fontWeight: '700',
  },
  urlsBlock: {
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(34, 53, 97, 0.7)',
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textMuted,
    marginBottom: 6,
  },
  urlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.sm,
    padding: SPACING.xs + 3,
    marginBottom: 6,
  },
  urlText: {
    flex: 1,
    marginLeft: 8,
    fontSize: 12.5,
    color: COLORS.primary,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
    marginTop: 1,
  },
  stepNumber: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.primary,
  },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  disclaimerText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 12.5,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  footerAction: {
    marginTop: SPACING.xs,
  },
});
