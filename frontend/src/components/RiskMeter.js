import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

// Animated horizontal risk meter displaying a 0-100 score
export default function RiskMeter({ score = 0, color = COLORS.primary }) {
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: safeScore,
      duration: 700,
      useNativeDriver: false, // width percentage animation
    }).start();
  }, [safeScore, widthAnim]);

  const fillWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const riskLabel =
    safeScore >= 60 ? 'High Risk' : safeScore >= 30 ? 'Moderate Risk' : 'Low Observed Risk';

  return (
    <View style={styles.wrapper}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>Risk Score</Text>
        <View style={styles.scoreGroup}>
          <Text style={[styles.scoreNumber, { color }]}>{safeScore}</Text>
          <Text style={styles.scoreMax}> / 100</Text>
        </View>
      </View>

      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            {
              width: fillWidth,
              backgroundColor: color,
            },
          ]}
        />
      </View>

      <View style={styles.scaleRow}>
        <Text style={styles.scaleText}>0 (Low)</Text>
        <Text style={[styles.riskTag, { color }]}>{riskLabel}</Text>
        <Text style={styles.scaleText}>100 (High)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: SPACING.md,
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs + 2,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  scoreGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  scoreNumber: {
    fontSize: 26,
    fontWeight: '800',
  },
  scoreMax: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  track: {
    height: 10,
    width: '100%',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.xs + 2,
  },
  scaleText: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  riskTag: {
    fontSize: 12,
    fontWeight: '700',
  },
});
