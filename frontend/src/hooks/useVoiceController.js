import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getSpeechRecognitionModule,
  getVoiceRuntimeSupport,
  requestVoicePermissionsSafely,
  resolveSupportedSttLocale,
  speakTextWithFallback,
  stopSpeakingNow,
} from '../services/voiceRuntime';

/**
 * Shared state controller for ScamCheck's Voice Assistant & Dashboard mic widget.
 * Never secretly records audio; stops recording and speech cleanly on Cancel or unmount.
 */
export function useVoiceController({ language = 'en', onFinalTranscript } = {}) {
  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'speaking'
  const [transcript, setTranscript] = useState('');
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [lastSpokenText, setLastSpokenText] = useState('');

  const cancelledRef = useRef(false);
  const finalHandledRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  const runtimeSupport = getVoiceRuntimeSupport();

  const stopListening = useCallback(() => {
    const stt = getSpeechRecognitionModule();
    try {
      stt?.stop?.();
    } catch {
      // Ignore if recognizer is already idle
    }
    setVoiceState((prev) => (prev === 'listening' ? 'processing' : prev));
  }, []);

  const stopSpeaking = useCallback(async () => {
    await stopSpeakingNow();
    setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
  }, []);

  const cancelVoice = useCallback(async () => {
    cancelledRef.current = true;
    const stt = getSpeechRecognitionModule();
    try {
      stt?.abort?.();
    } catch {
      // Ignore abort errors
    }
    await stopSpeakingNow();
    setVoiceState('idle');
    setStatusMessage('');
  }, []);

  const speakText = useCallback(
    async (text, langOverride) => {
      if (!text) return;
      cancelledRef.current = false;
      setLastSpokenText(text);
      setVoiceState('speaking');
      const res = await speakTextWithFallback(text, langOverride || language, {
        onStart: () => {
          if (!cancelledRef.current) setVoiceState('speaking');
        },
        onDone: () => {
          setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
        },
        onStopped: () => {
          setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
        },
        onError: () => {
          setVoiceState((prev) => (prev === 'speaking' ? 'idle' : prev));
        },
      });
      if (res?.fallbackNotice) {
        setStatusMessage(res.fallbackNotice);
      }
    },
    [language]
  );

  const replayLast = useCallback(async () => {
    if (!lastSpokenText) return;
    await speakText(lastSpokenText, language);
  }, [lastSpokenText, language, speakText]);

  // Attach native speech-recognition event listeners ONLY when module exists (dev/prod build)
  useEffect(() => {
    const stt = getSpeechRecognitionModule();
    if (!stt || typeof stt.addListener !== 'function') return undefined;

    const subStart = stt.addListener('start', () => {
      if (!cancelledRef.current) {
        setVoiceState('listening');
      }
    });

    const subResult = stt.addListener('result', (event) => {
      if (cancelledRef.current) return;
      const top = event?.results?.[0]?.transcript || '';
      if (top) {
        setTranscript(top);
      }
      if (event?.isFinal && top && !finalHandledRef.current) {
        finalHandledRef.current = true;
        setVoiceState('processing');
        onFinalRef.current?.(top);
      }
    });

    const subEnd = stt.addListener('end', () => {
      setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
    });

    const subError = stt.addListener('error', (event) => {
      const code = event?.error;
      if (code === 'aborted') return;
      if (code === 'not-allowed') {
        setPermissionDenied(true);
      }
      setStatusMessage(
        code === 'language-not-supported'
          ? 'Selected language speech pack is unavailable on this device. Please type below or switch language.'
          : event?.message || 'Speech recognition did not catch anything. You can type or try again.'
      );
      setVoiceState('idle');
    });

    return () => {
      subStart?.remove?.();
      subResult?.remove?.();
      subEnd?.remove?.();
      subError?.remove?.();
    };
  }, []);

  // Ensure microphone and TTS always stop on unmount
  useEffect(() => {
    return () => {
      const stt = getSpeechRecognitionModule();
      try {
        stt?.abort?.();
      } catch {
        // Ignore cleanup failure
      }
      stopSpeakingNow();
    };
  }, []);

  const startListening = useCallback(async () => {
    cancelledRef.current = false;
    finalHandledRef.current = false;
    setStatusMessage('');
    await stopSpeakingNow();

    const perm = await requestVoicePermissionsSafely();
    if (!perm.granted) {
      if (!perm.unavailable) {
        setPermissionDenied(true);
      }
      setStatusMessage(perm.message);
      setVoiceState('idle');
      return false;
    }

    setPermissionDenied(false);
    const stt = getSpeechRecognitionModule();
    if (!stt) {
      setStatusMessage('Speech recognition requires a native build. Use manual input below.');
      return false;
    }

    const localeInfo = await resolveSupportedSttLocale(language);
    if (localeInfo.fallbackUsed) {
      setStatusMessage(
        `Speech locale ${localeInfo.locale} may require an offline voice pack on this device.`
      );
    }

    try {
      setVoiceState('listening');
      stt.start({
        lang: localeInfo.locale,
        interimResults: true,
        continuous: false,
      });
      return true;
    } catch (error) {
      setVoiceState('idle');
      setStatusMessage(error?.message || 'Could not start speech recognition.');
      return false;
    }
  }, [language]);

  return {
    voiceState,
    setVoiceState,
    transcript,
    setTranscript,
    permissionDenied,
    statusMessage,
    setStatusMessage,
    lastSpokenText,
    setLastSpokenText,
    runtimeSupport,
    startListening,
    stopListening,
    cancelVoice,
    speakText,
    stopSpeaking,
    replayLast,
  };
}
