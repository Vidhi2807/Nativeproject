import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { RADIUS, SPACING } from '../constants/theme';

/**
 * Reusable themed form input with label and optional multiline sizing.
 */
export default function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  minHeight,
  inputStyle,
  ...rest
}) {
  const { colors } = useApp();

  return (
    <View style={styles.field}>
      {label ? (
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      ) : null}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        style={[
          styles.input,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.border,
            color: colors.text,
          },
          multiline && { minHeight: minHeight || 88 },
          inputStyle,
        ]}
        {...rest}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    marginBottom: SPACING.sm + 4,
  },
  label: {
    fontSize: 13.5,
    fontWeight: '700',
    marginBottom: SPACING.xs + 2,
  },
  input: {
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 10,
    fontSize: 14,
  },
});
