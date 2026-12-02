import { useCallback } from 'react';
import { Alert } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useApp } from '../context/AppContext';
import { classifyInputContent } from '../services/shareIntake';

/**
 * Reads clipboard content ONLY when explicitly triggered by user tap.
 * Classifies copied text vs URL and updates shared voice/scan context.
 */
export function useClipboardCheck() {
  const { t, setSharedContext } = useApp();

  const readAndClassifyClipboard = useCallback(async () => {
    try {
      const clipText = await Clipboard.getStringAsync();
      const classified = classifyInputContent(clipText);
      if (!classified.ok) {
        Alert.alert(t('smart.clipboardEmptyTitle'), t('smart.clipboardEmptyBody'));
        return null;
      }

      setSharedContext?.({
        text: classified.text,
        mode: classified.mode,
        source: 'clipboard',
      });

      return classified;
    } catch {
      Alert.alert(t('smart.clipboardErrorTitle'), t('smart.clipboardErrorBody'));
      return null;
    }
  }, [t, setSharedContext]);

  return { readAndClassifyClipboard };
}
