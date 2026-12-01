import { Platform } from 'react-native';
import { analyzeMessageLocally } from '../utils/scamAnalyzer';

// Android emulator uses 10.0.2.2 to reach the computer's localhost
export const DEFAULT_API_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://127.0.0.1:5000';

// Send text to backend API first, and fall back to on-device rules if unreachable
export async function analyzeContent({
  text,
  mode = 'message',
  useBackend = true,
  apiUrl = DEFAULT_API_URL,
}) {
  if (!useBackend) {
    return {
      source: 'local',
      result: analyzeMessageLocally(text, mode),
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const response = await fetch(`${apiUrl}/api/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, mode }),
      signal: controller.signal,
    });

    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.error || 'Analysis request failed');
    }

    return {
      source: 'backend',
      result: data.result,
    };
  } catch (error) {
    // Graceful fallback ensures demo works even without active Wi-Fi/localhost tunnel
    return {
      source: 'local',
      fallbackReason: error.message,
      result: analyzeMessageLocally(text, mode),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
