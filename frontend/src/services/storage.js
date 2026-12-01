import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_API_URL } from './api';

const HISTORY_KEY = '@scamcheck_history_v1';
const PREFS_KEY = '@scamcheck_preferences_v1';
const MAX_HISTORY_ITEMS = 50;

export const DEFAULT_PREFERENCES = {
  saveHistory: true,
  useBackendApi: true,
  apiUrl: DEFAULT_API_URL,
};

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

// Save a newly analyzed message or link to the top of history
export async function saveHistoryItem({ inputText, analysis, source }) {
  try {
    const existing = await getHistory();
    const newEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      inputText,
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

// Load app preferences (with safe defaults)
export async function getPreferences() {
  try {
    const raw = await AsyncStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch (error) {
    console.warn('Failed to load preferences:', error.message);
    return DEFAULT_PREFERENCES;
  }
}

// Persist updated app preferences
export async function savePreferences(partialPrefs) {
  try {
    const current = await getPreferences();
    const updated = { ...current, ...partialPrefs };
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.warn('Failed to save preferences:', error.message);
    return null;
  }
}
