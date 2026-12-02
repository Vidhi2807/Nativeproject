import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';
import ScreenContainer from '../components/ScreenContainer';
import AppHeader from '../components/AppHeader';
import { SPACING } from '../constants/theme';

/**
 * Shared screen layout for ScamCheck drawer and tab pages.
 * Provides safe-area background, unified AppHeader, optional scroll/keyboard handling.
 */
export default function MainLayout({
  title,
  subtitle,
  rightAction,
  scrollable = false,
  keyboardAware = false,
  noPadding = false,
  contentContainerStyle,
  children,
}) {
  const body = scrollable ? (
    <ScrollView
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.scrollContent, contentContainerStyle]}
    >
      {children}
    </ScrollView>
  ) : (
    children
  );

  return (
    <ScreenContainer noPadding={noPadding}>
      {title ? (
        <AppHeader title={title} subtitle={subtitle} rightAction={rightAction} />
      ) : null}

      {keyboardAware ? (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {body}
        </KeyboardAvoidingView>
      ) : (
        body
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
});
