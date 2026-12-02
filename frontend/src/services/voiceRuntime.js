import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { requireOptionalNativeModule } from 'expo-modules-core';
import * as Speech from 'expo-speech';
import { FALLBACK_LOCALES, getSpeechLocaleForLanguage } from './voiceCommands';

let cachedSpeechModule = null;

/**
 * Safely retrieves the ExpoSpeechRecognition native module ONLY when present
 * (Custom Development Build / APK / IPA). Prevents crashes in Expo Go or Web.
 */
export function getSpeechRecognitionModule() {
  if (Platform.OS === 'web') return null;
  if (cachedSpeechModule) return cachedSpeechModule;

  const optionalNative = requireOptionalNativeModule('ExpoSpeechRecognition');
  if (!optionalNative) {
    return null;
  }

  try {
    const pkg = require('expo-speech-recognition');
    cachedSpeechModule = pkg?.ExpoSpeechRecognitionModule || optionalNative;
    return cachedSpeechModule;
  } catch {
    return null;
  }
}

export function getVoiceRuntimeSupport() {
  const isExpoGo = Constants?.appOwnership === 'expo';
  const sttModule = getSpeechRecognitionModule();

  return {
    platform: Platform.OS,
    isExpoGo,
    speechRecognitionAvailable: Platform.OS !== 'web' && !isExpoGo && Boolean(sttModule),
    ttsAvailable: Platform.OS !== 'web',
  };
}

/**
 * Requests microphone & speech-recognition permissions ONLY when the user explicitly starts voice input.
 */
export async function requestVoicePermissionsSafely() {
  const sttModule = getSpeechRecognitionModule();
  if (!sttModule) {
    return {
      granted: false,
      unavailable: true,
      message: 'Speech-to-text requires a native Development/APK build (not supported inside Expo Go).',
    };
  }

  try {
    const res = await sttModule.requestPermissionsAsync();
    return {
      granted: Boolean(res?.granted),
      canAskAgain: res?.canAskAgain,
      unavailable: false,
      message: res?.granted
        ? ''
        : 'Microphone permission was denied. Enable it in device settings or use manual typing below.',
    };
  } catch (error) {
    return {
      granted: false,
      unavailable: true,
      message: error?.message || 'Unable to request microphone permission.',
    };
  }
}

/**
 * Resolves whether the requested locale is supported on the device's speech engine,
 * falling back cleanly to a supported variant or default if needed.
 */
export async function resolveSupportedSttLocale(language = 'en') {
  const sttModule = getSpeechRecognitionModule();
  const candidates = FALLBACK_LOCALES[language] || [getSpeechLocaleForLanguage(language)];

  if (!sttModule || typeof sttModule.getSupportedLocales !== 'function') {
    return { locale: candidates[0], exactMatch: true, fallbackUsed: false };
  }

  try {
    const result = await sttModule.getSupportedLocales({});
    const installed = result?.installedLocales || [];
    const supported = result?.locales || [];
    const pool = installed.length > 0 ? installed : supported;

    if (pool.length === 0) {
      return { locale: candidates[0], exactMatch: true, fallbackUsed: false };
    }

    const lowerPool = pool.map((l) => String(l).toLowerCase());
    for (const cand of candidates) {
      const idx = lowerPool.indexOf(cand.toLowerCase());
      if (idx !== -1) {
        return { locale: pool[idx], exactMatch: true, fallbackUsed: false };
      }
      const prefix = cand.split('-')[0].toLowerCase();
      const prefixIdx = lowerPool.findIndex((l) => l.startsWith(prefix));
      if (prefixIdx !== -1) {
        return { locale: pool[prefixIdx], exactMatch: true, fallbackUsed: false };
      }
    }

    return { locale: candidates[0], exactMatch: false, fallbackUsed: true };
  } catch {
    return { locale: candidates[0], exactMatch: true, fallbackUsed: false };
  }
}

/**
 * Speaks a concise summary aloud in the selected app language using expo-speech,
 * matching installed device TTS voices when available.
 */
export async function speakTextWithFallback(
  text,
  language = 'en',
  { onStart, onDone, onStopped, onError } = {}
) {
  if (!text || Platform.OS === 'web') {
    onDone?.();
    return { spoke: false, fallbackNotice: '' };
  }

  try {
    await Speech.stop();

    const candidates = FALLBACK_LOCALES[language] || [getSpeechLocaleForLanguage(language)];
    let selectedLocale = candidates[0];
    let selectedVoiceId;
    let fallbackNotice = '';

    try {
      const voices = await Speech.getAvailableVoicesAsync();
      if (Array.isArray(voices) && voices.length > 0) {
        const match =
          voices.find((v) =>
            candidates.some((c) => String(v.language).toLowerCase() === c.toLowerCase())
          ) ||
          voices.find((v) =>
            candidates.some((c) =>
              String(v.language).toLowerCase().startsWith(c.split('-')[0].toLowerCase())
            )
          );

        if (match) {
          selectedLocale = match.language;
          selectedVoiceId = match.identifier;
        } else if (language !== 'en') {
          fallbackNotice = 'Device TTS voice for this language may require downloading speech data in Android/iOS settings.';
        }
      }
    } catch {
      // Proceed cleanly with BCP-47 locale tag
    }

    Speech.speak(text, {
      language: selectedLocale,
      ...(selectedVoiceId ? { voice: selectedVoiceId } : {}),
      rate: 0.96,
      pitch: 1.0,
      onStart,
      onDone,
      onStopped,
      onError,
    });

    return { spoke: true, fallbackNotice };
  } catch (error) {
    onError?.(error);
    return { spoke: false, fallbackNotice: error?.message || 'Speech output unavailable.' };
  }
}

export async function stopSpeakingNow() {
  try {
    await Speech.stop();
  } catch {
    // No-op if nothing playing
  }
}
