import React from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { ShareIntentProvider } from 'expo-share-intent';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppProvider } from '../context/AppContext';

/**
 * Composes root application providers cleanly outside navigation and screen components.
 * Native Share Sheet listeners are disabled inside Expo Go and Web to prevent startup crashes.
 */
export default function AppProviders({ children }) {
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
          <AppProvider>{children}</AppProvider>
        </ShareIntentProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
