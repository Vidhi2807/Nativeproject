import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useShareIntentContext } from 'expo-share-intent';
import { useApp } from '../context/AppContext';
import { parseIncomingSharePayload } from '../services/shareIntake';

/**
 * Handles incoming OS Share-Sheet intents (cold start and background resume),
 * deduplicates repeated events, and navigates to the scanner input once ready.
 */
export function useShareIntentHandler({ navigationRef, showSplash, navReady }) {
  const [pendingShare, setPendingShare] = useState(null);
  const lastShareRef = useRef({ signature: '', timestamp: 0 });
  const { t, setSharedContext } = useApp();
  const { hasShareIntent, shareIntent, resetShareIntent, error: shareError } =
    useShareIntentContext();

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

    const now = Date.now();
    if (
      lastShareRef.current.signature === parsed.signature &&
      now - lastShareRef.current.timestamp < 2500
    ) {
      resetShareIntent();
      return;
    }

    lastShareRef.current = { signature: parsed.signature, timestamp: now };
    setSharedContext?.({ text: parsed.text, mode: parsed.mode, source: 'share' });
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
  }, [showSplash, navReady, pendingShare, navigationRef]);
}
