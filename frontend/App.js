import React, { useEffect, useRef, useState } from 'react';
import { Alert, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Constants from 'expo-constants';
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent';
import {
  createNavigationContainerRef,
  DarkTheme,
  DefaultTheme,
  NavigationContainer,
} from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AppNavigator from './src/navigation/AppNavigator';
import SplashScreen from './src/screens/SplashScreen';
import { AppProvider, useApp } from './src/context/AppContext';
import { parseIncomingSharePayload } from './src/services/shareIntake';

export const navigationRef = createNavigationContainerRef();

function RootAppContent() {
  const [showSplash, setShowSplash] = useState(true);
  const [navReady, setNavReady] = useState(false);
  const [pendingShare, setPendingShare] = useState(null);
  const lastShareRef = useRef({ signature: '', timestamp: 0 });

  const { colors, themeMode, t, setSharedContext } = useApp();
  const { hasShareIntent, shareIntent, resetShareIntent, error: shareError } =
    useShareIntentContext();

  // Receive incoming share intent (supports both cold start and app in background)
  useEffect(() => {
    if (!hasShareIntent) return;

    const parsed = parseIncomingSharePayload(shareIntent);
    if (!parsed.ok) {
      resetShareIntent();
      if (parsed.reason === 'unsupported_file') {
        Alert.alert(t('smart.unsupportedTitle'), t('smart.unsupportedBody'));
      }
      return;
    }

    // Prevent duplicate share-intent events from opening or scanning twice
    const now = Date.now();
    if (
      lastShareRef.current.signature === parsed.signature &&
      now - lastShareRef.current.timestamp < 2500
    ) {
      resetShareIntent();
      return;
    }

    lastShareRef.current = { signature: parsed.signature, timestamp: now };
    setSharedContext({ text: parsed.text, mode: parsed.mode, source: 'share' });
    setPendingShare({
      text: parsed.text,
      mode: parsed.mode,
      intakeId: now,
    });
    resetShareIntent();
  }, [hasShareIntent, shareIntent, resetShareIntent, t, setSharedContext]);

  useEffect(() => {
    if (shareError) {
      resetShareIntent();
    }
  }, [shareError, resetShareIntent]);

  // Navigate to the existing scanner input once Splash finishes and Navigation is ready
  useEffect(() => {
    if (showSplash || !navReady || !pendingShare || !navigationRef.isReady()) {
      return;
    }

    const targetScreen = pendingShare.mode === 'link' ? 'ScanLink' : 'ScanMessage';
    navigationRef.navigate('DrawerRoot', {
      screen: targetScreen,
      params: {
        mode: pendingShare.mode,
        prefillText: pendingShare.text,
        intakeSource: 'share',
        intakeId: pendingShare.intakeId,
      },
    });
    setPendingShare(null);
  }, [showSplash, navReady, pendingShare]);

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
  const disableNativeShare =
    Platform.OS === 'web' || Constants?.appOwnership === 'expo';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ShareIntentProvider
          options={{
            disabled: disableNativeShare,
            resetOnBackground: true,
          }}
        >
          <AppProvider>
            <RootAppContent />
          </AppProvider>
        </ShareIntentProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
