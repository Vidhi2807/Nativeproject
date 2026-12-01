import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScreenContainer from '../components/ScreenContainer';
import { analyzeContent } from '../services/api';
import { getPreferences, saveHistoryItem } from '../services/storage';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../constants/theme';

const SCAN_STEPS = [
  'Reading message structure & keywords',
  'Extracting and inspecting URLs',
  'Computing preliminary risk score',
];

export default function AnalysisScreen({ route, navigation }) {
  const { text = '', mode = 'message' } = route.params || {};
  const [activeStep, setActiveStep] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const spinAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.12,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );

    const spinLoop = Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 1800,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    pulseLoop.start();
    spinLoop.start();

    return () => {
      pulseLoop.stop();
      spinLoop.stop();
    };
  }, [pulseAnim, spinAnim]);

  useEffect(() => {
    let cancelled = false;

    async function runScan() {
      if (!text.trim()) {
        setErrorMessage('No message or link was provided for analysis.');
        return;
      }

      const stepTimer1 = setTimeout(() => {
        if (!cancelled) setActiveStep(1);
      }, 450);

      const stepTimer2 = setTimeout(() => {
        if (!cancelled) setActiveStep(2);
      }, 900);

      try {
        const prefs = await getPreferences();

        const [response] = await Promise.all([
          analyzeContent({
            text,
            mode,
            useBackend: prefs.useBackendApi,
            apiUrl: prefs.apiUrl,
          }),
          new Promise((resolve) => setTimeout(resolve, 1350)),
        ]);

        if (prefs.saveHistory) {
          await saveHistoryItem({
            inputText: text,
            analysis: response.result,
            source: response.source,
          });
        }

        if (!cancelled) {
          navigation.replace('Result', {
            inputText: text,
            analysis: response.result,
            source: response.source,
          });
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(error.message || 'Unable to complete analysis.');
        }
      } finally {
        clearTimeout(stepTimer1);
        clearTimeout(stepTimer2);
      }
    }

    runScan();

    return () => {
      cancelled = true;
    };
  }, [text, mode, navigation]);

  const spinInterpolate = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  if (errorMessage) {
    return (
      <ScreenContainer style={styles.center}>
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={44} color={COLORS.danger} />
          <Text style={[TYPOGRAPHY.title, styles.errorTitle]}>Analysis Stopped</Text>
          <Text style={[TYPOGRAPHY.body, styles.errorBody]}>{errorMessage}</Text>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer style={styles.center}>
      <View style={styles.scanCard}>
        <View style={styles.radarBox}>
          <Animated.View
            style={[
              styles.spinnerRing,
              { transform: [{ rotate: spinInterpolate }] },
            ]}
          />
          <Animated.View
            style={[
              styles.shieldCircle,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <Ionicons name="shield-half" size={40} color={COLORS.primary} />
          </Animated.View>
        </View>

        <Text style={[TYPOGRAPHY.title, styles.title]}>Analyzing Content...</Text>
        <Text style={[TYPOGRAPHY.body, styles.subtitle]}>
          Checking for known scam signals and suspicious URL patterns
        </Text>

        <View style={styles.stepsList}>
          {SCAN_STEPS.map((label, index) => {
            const done = index < activeStep;
            const current = index === activeStep;
            return (
              <View key={label} style={styles.stepRow}>
                <Ionicons
                  name={
                    done
                      ? 'checkmark-circle'
                      : current
                      ? 'radio-button-on'
                      : 'ellipse-outline'
                  }
                  size={18}
                  color={done ? COLORS.safe : current ? COLORS.primary : COLORS.textMuted}
                />
                <Text
                  style={[
                    styles.stepText,
                    (done || current) && styles.stepTextActive,
                  ]}
                >
                  {label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  radarBox: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  spinnerRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2.5,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    borderTopColor: COLORS.primary,
  },
  shieldCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 6,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  stepsList: {
    width: '100%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  stepText: {
    marginLeft: SPACING.sm,
    fontSize: 13,
    color: COLORS.textMuted,
  },
  stepTextActive: {
    color: COLORS.text,
    fontWeight: '600',
  },
  errorCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  errorTitle: {
    marginTop: SPACING.sm,
  },
  errorBody: {
    marginTop: 6,
    textAlign: 'center',
    marginBottom: SPACING.lg,
  },
  backBtn: {
    backgroundColor: COLORS.primaryDark,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
  },
  backBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
