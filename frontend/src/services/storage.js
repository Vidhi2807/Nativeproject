import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { DEFAULT_API_URL } from './api';

const HISTORY_KEY = '@scamcheck_history_v1';
const PREFS_KEY = '@scamcheck_preferences_v1';
const USER_KEY = '@scamcheck_user_v1';
const SECURE_SESSION_KEY = 'scamcheck_auth_session_v1';
const SAVED_REPORTS_KEY = '@scamcheck_saved_reports_v1';
const NOTIFICATIONS_KEY = '@scamcheck_notifications_v1';
const LOCAL_REPORTS_KEY = '@scamcheck_local_reports_v1';
const LOCAL_FEEDBACK_KEY = '@scamcheck_local_feedback_v1';
const LEARN_PROGRESS_KEY = '@scamcheck_learn_progress_v1';
const MAX_HISTORY_ITEMS = 50;

export const DEFAULT_PREFERENCES = {
  saveHistory: true,
  useBackendApi: true,
  apiUrl: DEFAULT_API_URL,
  themeMode: 'dark',
  language: 'en',
  notificationsEnabled: true,
  highRiskAlerts: true,
  privacyMaskHistory: false,
  hideHomePreviews: false,
};

const DEFAULT_NOTIFICATIONS = [
  {
    id: 'welcome-tip-1',
    title: 'Welcome to ScamCheck v1.0.0',
    body: 'Paste any suspicious SMS, WhatsApp text, or link to run a preliminary safety check. Real scam alerts and report updates will appear here.',
    severity: 'info',
    category: 'announcement',
    read: false,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'safety-tip-2',
    title: 'UPI & QR Safety Reminder',
    body: 'You never need to enter a UPI PIN or scan a QR code to receive money.',
    severity: 'warning',
    category: 'safety_update',
    read: false,
    createdAt: new Date().toISOString(),
  },
];

// Load all saved scan results from device storage
export async function getHistory() {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn('Failed to load history:', error.message);
    return [];
  }
}

// Mask phone numbers, OTP-like codes, passwords/PINs, CVVs, and UPI IDs when privacy mode is enabled
export function maskSensitiveForHistory(text) {
  if (typeof text !== 'string') return '';
  return text
    .replace(/\b(password|passcode|mpin|pin|otp|secret)\s*(?:is|:|=|-)\s*([^\s,;]{3,})/gi, '$1: [REDACTED]')
    .replace(/\b(cvv|cvc)\s*(?:is|:|=|-)?\s*\d{3,4}\b/gi, '$1: [REDACTED]')
    .replace(/\b[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}\b/g, '[MASKED_UPI]')
    .replace(/(\+?\d[\d\s-]{8,}\d)/g, '[MASKED_NUMBER]')
    .replace(/\b(\d{4,8})\b/g, '[MASKED_CODE]');
}

// Save a newly analyzed message or link to the top of history
export async function saveHistoryItem({ inputText, analysis, source }) {
  try {
    const [existing, prefs] = await Promise.all([getHistory(), getPreferences()]);
    const storedText = prefs.privacyMaskHistory
      ? maskSensitiveForHistory(inputText)
      : inputText;

    const newEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      inputText: storedText,
      analysis,
      source: source || 'local',
      createdAt: analysis?.analyzedAt || new Date().toISOString(),
    };

    const updated = [newEntry, ...existing].slice(0, MAX_HISTORY_ITEMS);
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return newEntry;
  } catch (error) {
    console.warn('Failed to save history item:', error.message);
    return null;
  }
}

// Delete a single history entry by its ID
export async function deleteHistoryItem(id) {
  try {
    const existing = await getHistory();
    const updated = existing.filter((item) => item.id !== id);
    await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.warn('Failed to delete history item:', error.message);
    return null;
  }
}

// Clear all saved history entries
export async function clearHistory() {
  try {
    await AsyncStorage.removeItem(HISTORY_KEY);
    return true;
  } catch (error) {
    console.warn('Failed to clear history:', error.message);
    return false;
  }
}

// Load app preferences (with safe defaults; backend endpoint stays internal)
export async function getPreferences() {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return {
      ...DEFAULT_PREFERENCES,
      ...JSON.parse(raw),
      useBackendApi: true,
      apiUrl: DEFAULT_API_URL,
    };
  } catch (error) {
    console.warn('Failed to load preferences:', error.message);
    return DEFAULT_PREFERENCES;
  }
}

// Persist updated app preferences
export async function savePreferences(partialPrefs) {
  try {
    const current = await getPreferences();
    const updated = {
      ...current,
      ...partialPrefs,
      useBackendApi: true,
      apiUrl: DEFAULT_API_URL,
    };
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.warn('Failed to save preferences:', error.message);
    return null;
  }
}

// --- Secure User Session Helpers ---
export async function getStoredUser() {
  try {
    const secureRaw = await SecureStore.getItemAsync(SECURE_SESSION_KEY);
    if (secureRaw) {
      const parsed = JSON.parse(secureRaw);
      if (parsed && parsed.email) return parsed;
    }
  } catch {
    // SecureStore unavailable (e.g. web or restricted environment); fall back to AsyncStorage
  }

  try {
    const raw = await AsyncStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.email) return null;
    // Migrate legacy session into SecureStore when available
    try {
      await SecureStore.setItemAsync(SECURE_SESSION_KEY, JSON.stringify(parsed));
    } catch {
      // ignore fallback migration error
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function saveStoredUser(user) {
  if (!user) return false;
  const serialized = JSON.stringify(user);
  let savedSecurely = false;

  try {
    await SecureStore.setItemAsync(SECURE_SESSION_KEY, serialized);
    savedSecurely = true;
  } catch {
    savedSecurely = false;
  }

  try {
    if (savedSecurely) {
      await AsyncStorage.removeItem(USER_KEY);
    } else {
      await AsyncStorage.setItem(USER_KEY, serialized);
    }
    return true;
  } catch {
    return savedSecurely;
  }
}

export async function clearStoredUser() {
  try {
    await SecureStore.deleteItemAsync(SECURE_SESSION_KEY);
  } catch {
    // ignore if unavailable
  }

  try {
    await AsyncStorage.removeItem(USER_KEY);
    return true;
  } catch {
    return false;
  }
}

// --- Bookmarked / Saved Reports ---
export async function getSavedReports() {
  try {
    const raw = await AsyncStorage.getItem(SAVED_REPORTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function toggleSavedReport(reportEntry) {
  try {
    const existing = await getSavedReports();
    const key = reportEntry.inputText;
    const exists = existing.some((item) => item.inputText === key);

    const updated = exists
      ? existing.filter((item) => item.inputText !== key)
      : [
        {
          id: reportEntry.id || `saved-${Date.now()}`,
          inputText: reportEntry.inputText,
          analysis: reportEntry.analysis,
          source: reportEntry.source || 'local',
          savedAt: new Date().toISOString(),
        },
        ...existing,
      ].slice(0, 30);

    await AsyncStorage.setItem(SAVED_REPORTS_KEY, JSON.stringify(updated));
    return { savedReports: updated, isSaved: !exists };
  } catch {
    return null;
  }
}

// --- Notifications ---
export async function getNotifications() {
  try {
    const raw = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
    if (!raw) {
      await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(DEFAULT_NOTIFICATIONS));
      return DEFAULT_NOTIFICATIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_NOTIFICATIONS;
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export async function addNotification(item) {
  try {
    const existing = await getNotifications();
    const entry = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: item.title,
      body: item.body,
      severity: item.severity || 'info',
      category: item.category || 'safety_update',
      read: false,
      createdAt: new Date().toISOString(),
    };
    const updated = [entry, ...existing].slice(0, 30);
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export async function markAllNotificationsRead() {
  try {
    const existing = await getNotifications();
    const updated = existing.map((n) => ({ ...n, read: true }));
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export async function clearNotifications() {
  try {
    await AsyncStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify([]));
    return [];
  } catch {
    return null;
  }
}

// --- Offline Fallbacks for Community Reports & Feedback ---
export async function getLocalReports() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_REPORTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveLocalReport(report) {
  try {
    const existing = await getLocalReports();
    const updated = [report, ...existing].slice(0, 30);
    await AsyncStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(updated));
    return updated;
  } catch {
    return null;
  }
}

export async function getLocalFeedback() {
  try {
    const raw = await AsyncStorage.getItem(LOCAL_FEEDBACK_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveLocalFeedback(item) {
  try {
    const existing = await getLocalFeedback();
    const updated = [item, ...existing].slice(0, 30);
    await AsyncStorage.setItem(LOCAL_FEEDBACK_KEY, JSON.stringify(updated));
    return updated;
  } catch {

    return null;
  }
}

// --- Learn About Scams Knowledge Progress ---
export async function getLearnProgress() {
  try {
    const raw = await AsyncStorage.getItem(LEARN_PROGRESS_KEY);
    if (!raw) return { readArticles: [], passedQuizzes: [] };
    const parsed = JSON.parse(raw);
    return {
      readArticles: Array.isArray(parsed.readArticles) ? parsed.readArticles : [],
      passedQuizzes: Array.isArray(parsed.passedQuizzes) ? parsed.passedQuizzes : [],
    };
  } catch {
    return { readArticles: [], passedQuizzes: [] };
  }
}

export async function saveLearnProgress(progress) {
  try {
    await AsyncStorage.setItem(LEARN_PROGRESS_KEY, JSON.stringify(progress));
    return progress;
  } catch {
    return null;
  }
}
