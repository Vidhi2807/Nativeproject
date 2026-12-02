import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

/**
 * Reusable themed card container used across Dashboard, Settings, Forms, and Info screens.
 */
export default function SectionCard({ children, style, borderColor, backgroundColor }) {
  const { colors } = useApp();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: backgroundColor || colors.surface,
          borderColor: borderColor || colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
});
