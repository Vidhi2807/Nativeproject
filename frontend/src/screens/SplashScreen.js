import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

// Animated launch screen shown briefly while essential local app state initializes
export default function SplashScreen({ isReady = true, onFinish }) {
  const fadeAnim = useRef(new Animated.Value(0.85)).current;
  const scaleAnim = useRef(new Animated.Value(0.94)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0.15)).current;
  const onFinishRef = useRef(onFinish);
  const hasFinishedRef = useRef(false);
  const [entranceDone, setEntranceDone] = useState(false);

  onFinishRef.current = onFinish;

  const completeSplash = useRef(() => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 140,
      useNativeDriver: true,
    }).start(() => {
      if (onFinishRef.current) {
        onFinishRef.current();
      }
    });
  }).current;

  useEffect(() => {
    // 1. Fast entrance animation without delaying readiness
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        speed: 24,
        bounciness: 6,
        useNativeDriver: true,
      }),
      Animated.timing(progressAnim, {
        toValue: 0.72,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setEntranceDone(true);
    });

    // 2. Subtle shield pulse loop while visible
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.06,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    );
    pulseLoop.start();

    // Safety cap so startup never stalls on unexpected AsyncStorage delays
    const maxWaitTimer = setTimeout(() => {
      completeSplash();
    }, 1400);

    return () => {
      clearTimeout(maxWaitTimer);
      pulseLoop.stop();
    };
  }, [fadeAnim, scaleAnim, pulseAnim, progressAnim, completeSplash]);

  // 3. Complete loading bar and transition out as soon as essential initialization finishes
  useEffect(() => {
    if (!isReady || !entranceDone || hasFinishedRef.current) return;

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 90,
      useNativeDriver: true,
    }).start(() => {
      completeSplash();
    });
  }, [isReady, entranceDone, progressAnim, completeSplash]);

  return (
    <LinearGradient
      colors={['#050914', COLORS.background, '#0D1B3E']}
      style={styles.container}
    >
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Outer glowing shield ring */}
        <Animated.View
          style={[
            styles.outerRing,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <LinearGradient
            colors={[COLORS.primary, COLORS.accent]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.logoBadge}
          >
            <Ionicons name="shield-checkmark" size={52} color="#FFFFFF" />
          </LinearGradient>
        </Animated.View>

        <Text style={styles.appName}>ScamCheck</Text>
        <Text style={styles.tagline}>Check Before You Trust</Text>

        {/* Subtle progress bar */}
        <View style={styles.progressTrack}>
          <Animated.View
            style={[
              styles.progressFill,
              {
                transform: [{ scaleX: progressAnim }],
              },
            ]}
          />
        </View>
        <Text style={styles.loadingText}>Initializing safety rules...</Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xl,
  },
  content: {
    alignItems: 'center',
    width: '100%',
  },
  outerRing: {
    width: 122,
    height: 122,
    borderRadius: 61,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  logoBadge: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.text,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 6,
    letterSpacing: 0.4,
  },
  progressTrack: {
    width: 180,
    height: 4,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
    marginTop: SPACING.xl,
  },
  progressFill: {
    width: '100%',
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  loadingText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: SPACING.sm,
  },
});
