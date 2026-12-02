import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

const BARS = [0, 1, 2, 3, 4];

/**
 * Animated 5-bar waveform shown during Listening, Processing, or Speaking states.
 */
export default function VoiceWaveform({ active = false, color = '#06B6D4', mode = 'listening' }) {
  const anims = useRef(BARS.map(() => new Animated.Value(0.3))).current;

  useEffect(() => {
    if (!active) {
      anims.forEach((a) => {
        Animated.timing(a, {
          toValue: 0.28,
          duration: 180,
          useNativeDriver: true,
        }).start();
      });
      return;
    }

    const baseDuration = mode === 'listening' ? 320 : mode === 'speaking' ? 420 : 520;
    const loops = anims.map((anim, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(idx * 75),
          Animated.timing(anim, {
            toValue: 1,
            duration: baseDuration,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.25,
            duration: baseDuration,
            useNativeDriver: true,
          }),
        ])
      )
    );

    loops.forEach((l) => l.start());
    return () => {
      loops.forEach((l) => l.stop());
    };
  }, [active, mode, anims]);

  return (
    <View style={styles.row}>
      {BARS.map((idx) => (
        <Animated.View
          key={idx}
          style={[
            styles.bar,
            {
              backgroundColor: color,
              opacity: active ? 1 : 0.45,
              transform: [{ scaleY: anims[idx] }],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 30,
    gap: 5,
  },
  bar: {
    width: 4.5,
    height: 26,
    borderRadius: 3,
  },
});
