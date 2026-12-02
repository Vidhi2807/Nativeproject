import React, { useState } from 'react';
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
  const { colors, themeMode } = useApp();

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
    <>
      <StatusBar
        style={themeMode === 'light' ? 'dark' : 'light'}
        backgroundColor={colors.background}
      />
      {showSplash ? (
        <SplashScreen onFinish={() => setShowSplash(false)} />
      ) : (
        <NavigationContainer
          ref={navigationRef}
          theme={navTheme}
          onReady={() => setNavReady(true)}
        >
          <AppNavigator />
        </NavigationContainer>
      )}
    </>
  );
}

export default function App() {
  return (
    <AppProviders>
      <RootAppContent />
    </AppProviders>
  );
}
