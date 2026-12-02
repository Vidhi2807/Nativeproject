import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  createNavigationContainerRef,
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import AppProviders from './src/layouts/AppProviders';
import { useApp } from './src/context/AppContext';
import { useShareIntentHandler } from './src/hooks/useShareIntentHandler';

export const navigationRef = createNavigationContainerRef();

function RootAppContent() {
  const [showSplash, setShowSplash] = useState(true);
  const [navReady, setNavReady] = useState(false);
  const { colors, themeMode, isAppReady } = useApp();

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
  }, []);

  useShareIntentHandler({ navigationRef, showSplash, navReady });

  const baseTheme = themeMode === 'light' ? DefaultTheme : DarkTheme;
  const navTheme = {
    ...baseTheme,
    colors: {
      ...baseTheme.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <StatusBar
        style={themeMode === 'light' ? 'dark' : 'light'}
        backgroundColor={colors.background}
      />
      {isAppReady && (
        <NavigationContainer
          ref={navigationRef}
          theme={navTheme}
          onReady={() => setNavReady(true)}
        >
          <AppNavigator />
        </NavigationContainer>
      )}
      {showSplash && (
        <View style={StyleSheet.absoluteFill}>
          <SplashScreen isReady={isAppReady} onFinish={handleSplashFinish} />
        </View>
      )}
    </View>
  );
}

export default function App() {
  return (
    <AppProviders>
      <RootAppContent />
    </AppProviders>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
