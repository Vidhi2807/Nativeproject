import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo-modules-core';

/**
 * Reports whether native Share Sheet listening is active in this runtime.
 * Expo Go does not compile custom Android intent filters or iOS Share Extensions,
 * so a Development or Production build is required for native Share-to-ScamCheck.
 */
export function getShareRuntimeSupport() {
  const isExpoGo = Constants?.appOwnership === 'expo';
  const nativeModule = requireOptionalNativeModule('ExpoShareIntentModule');

  return {
    platform: Platform.OS,
    isExpoGo,
    nativeShareSupported: Platform.OS !== 'web' && !isExpoGo && Boolean(nativeModule),
    clipboardSupported: true,
  };
}
