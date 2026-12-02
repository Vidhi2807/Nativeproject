import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SPACING } from '../constants/theme';
import { useApp } from '../context/AppContext';

// Reusable safe-area wrapper supporting both Dark and Light themes
export default function ScreenContainer({ children, style, noPadding = false }) {
  const { colors } = useApp();

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'left', 'right']}
    >
      <View style={[styles.inner, noPadding && styles.noPadding, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  inner: {
    flex: 1,
    paddingHorizontal: SPACING.md,
  },
  noPadding: {
    paddingHorizontal: 0,
  },
});
