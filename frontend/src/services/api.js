
import { analyzeMessageLocally } from '../utils/scamAnalyzer';

// Your laptop's Wi-Fi IP address
export const DEFAULT_API_URL = 'http://192.168.1.71:5000';

// Send text to backend API first.
// If backend is unavailable, use the local analyzer.
export async function analyzeContent({
  text,
  mode = 'message',
  useBackend = true,
  apiUrl = DEFAULT_API_URL,
}) {
  // Use local analyzer if backend is disabled
  if (!useBackend) {
    return {
      source: 'local',
      result: analyzeMessageLocally(text, mode),
    };
  }

  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, 5000);

  try {
    const response = await fetch(`${apiUrl}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text,
        mode,
      }),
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
    console.log('Backend connection failed:', error.message);

    // Offline fallback
    return {
      source: 'local',
      fallbackReason: error.message,
      result: analyzeMessageLocally(text, mode),
    };

  } finally {
    clearTimeout(timeoutId);
  }
}
