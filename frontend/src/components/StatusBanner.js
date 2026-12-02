import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

const DEFAULT_ICONS = {
  danger: 'alert-circle-outline',
  warning: 'warning-outline',
  safe: 'checkmark-circle-outline',
  info: 'information-circle-outline',
};

/**
 * Reusable status, error, or privacy notice banner supporting danger/warning/safe/info variants.
 */
export default function StatusBanner({
  variant = 'info',
  icon,
  message,
  onDismiss,
  style,
}) {
  const { colors } = useApp();
  if (!message) return null;

  const palette = {
    danger: {
      bg: colors.dangerBg,
      border: `${colors.danger}55`,
      fg: colors.danger,
      text: colors.danger,
    },
    warning: {
      bg: colors.warningBg,
      border: `${colors.warning}55`,
      fg: colors.warning,
      text: colors.text,
    },
    safe: {
      bg: colors.safeBg,
      border: `${colors.safe}55`,
      fg: colors.safe,
      text: colors.safe,
    },
    info: {
      bg: colors.primarySoft,
      border: `${colors.primary}44`,
      fg: colors.primary,
      text: colors.textSecondary,
    },
  }[variant] || {
    bg: colors.primarySoft,
    border: `${colors.primary}44`,
    fg: colors.primary,
    text: colors.textSecondary,
  };

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: palette.bg, borderColor: palette.border },
        style,
      ]}
    >
      <Ionicons name={icon || DEFAULT_ICONS[variant]} size={17} color={palette.fg} />
      <Text style={[styles.text, { color: palette.text }]}>{message}</Text>
      {onDismiss ? (
        <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
          <Ionicons name="close" size={16} color={palette.fg} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 4,
    marginBottom: SPACING.sm + 2,
    gap: 8,
  },
  text: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
  },
});
