import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const GAUGE_SIZE = 132;
const RING_WIDTH = 11;

// Animated circular risk score gauge (0-100) with color-coded risk indicator
export default function RiskMeter({ score = 0, color }) {
  const { colors } = useApp();
  const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
  const activeColor = color || colors.primary;

  const progressAnim = useRef(new Animated.Value(0)).current;
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    progressAnim.setValue(0);
    const listenerId = progressAnim.addListener(({ value }) => {
      setDisplayScore(Math.round(value));
    });

    Animated.timing(progressAnim, {
      toValue: safeScore,
      duration: 850,
      useNativeDriver: false,
    }).start();

    return () => {
      progressAnim.removeListener(listenerId);
    };
  }, [safeScore, progressAnim]);

  // First 50% sweeps the right half-ring from -135deg to +45deg
  const rightRotate = progressAnim.interpolate({
    inputRange: [0, 50, 100],
    outputRange: ['-135deg', '45deg', '45deg'],
  });

  // Remaining 50-100% sweeps the left half-ring from -135deg to +45deg
  const leftRotate = progressAnim.interpolate({
    inputRange: [0, 50, 100],
    outputRange: ['-135deg', '-135deg', '45deg'],
  });

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  const riskLabel =
    safeScore >= 60 ? 'High Risk' : safeScore >= 30 ? 'Moderate Risk' : 'Low Observed Risk';

  return (
    <View
      style={[
        styles.wrapper,
        { backgroundColor: colors.surfaceAlt, borderColor: colors.border },
      ]}
    >
      {/* Circular Gauge */}
      <View style={styles.gaugeArea}>
        <View style={[styles.gaugeBase, { borderColor: colors.background }]}>
          {/* Right Half Clip */}
          <View style={styles.rightHalfClip}>
            <Animated.View
              style={[
                styles.halfRingRight,
                {
                  borderTopColor: activeColor,
                  borderRightColor: activeColor,
                  transform: [{ rotate: rightRotate }],
                },
              ]}
            />
          </View>

          {/* Left Half Clip */}
          <View style={styles.leftHalfClip}>
            <Animated.View
              style={[
                styles.halfRingLeft,
                {
                  borderBottomColor: activeColor,
                  borderLeftColor: activeColor,
                  transform: [{ rotate: leftRotate }],
                },
              ]}
            />
          </View>

          {/* Center Score Cutout */}
          <View style={[styles.innerCircle, { backgroundColor: colors.surface }]}>
            <Text style={[styles.scoreNumber, { color: activeColor }]}>
              {displayScore}
            </Text>
            <Text style={[styles.scoreMax, { color: colors.textMuted }]}>out of 100</Text>
          </View>
        </View>

        <View
          style={[
            styles.riskPill,
            { backgroundColor: `${activeColor}22`, borderColor: `${activeColor}55` },
          ]}
        >
          <View style={[styles.riskDot, { backgroundColor: activeColor }]} />
          <Text style={[styles.riskPillText, { color: activeColor }]}>{riskLabel}</Text>
        </View>
      </View>

      {/* Linear Color-Coded Indicator Strip */}
      <View style={[styles.track, { backgroundColor: colors.background }]}>
        <Animated.View
          style={[
            styles.fill,
            { width: barWidth, backgroundColor: activeColor },
          ]}
        />
      </View>

      <View style={styles.scaleRow}>
        <Text style={[styles.scaleText, { color: colors.textMuted }]}>0 (Low)</Text>
        <Text style={[styles.scaleText, { color: colors.textMuted }]}>30 (Suspicious)</Text>
        <Text style={[styles.scaleText, { color: colors.textMuted }]}>60+ (Likely Scam)</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginTop: SPACING.md,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
  },
  gaugeArea: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  gaugeBase: {
    width: GAUGE_SIZE,
    height: GAUGE_SIZE,
    borderRadius: GAUGE_SIZE / 2,
    borderWidth: RING_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  rightHalfClip: {
    position: 'absolute',
    top: -RING_WIDTH,
    right: -RING_WIDTH,
    width: GAUGE_SIZE / 2,
    height: GAUGE_SIZE,
    overflow: 'hidden',
  },
  halfRingRight: {
    width: GAUGE_SIZE,
    height: GAUGE_SIZE,
    borderRadius: GAUGE_SIZE / 2,
    borderWidth: RING_WIDTH,
    borderColor: 'transparent',
    position: 'absolute',
    right: 0,
    top: 0,
  },
  leftHalfClip: {
    position: 'absolute',
    top: -RING_WIDTH,
    left: -RING_WIDTH,
    width: GAUGE_SIZE / 2,
    height: GAUGE_SIZE,
    overflow: 'hidden',
  },
  halfRingLeft: {
    width: GAUGE_SIZE,
    height: GAUGE_SIZE,
    borderRadius: GAUGE_SIZE / 2,
    borderWidth: RING_WIDTH,
    borderColor: 'transparent',
    position: 'absolute',
    left: 0,
    top: 0,
  },
  innerCircle: {
    width: GAUGE_SIZE - RING_WIDTH * 2,
    height: GAUGE_SIZE - RING_WIDTH * 2,
    borderRadius: (GAUGE_SIZE - RING_WIDTH * 2) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 32,
    fontWeight: '800',
    lineHeight: 36,
  },
  scoreMax: {
    fontSize: 11,
    fontWeight: '600',
  },
  riskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: SPACING.sm,
  },
  riskDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  riskPillText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  track: {
    height: 8,
    width: '100%',
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  scaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  scaleText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
});
