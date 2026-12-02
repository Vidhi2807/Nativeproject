import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getThemeColors } from '../constants/theme';
import { localizeAnalysis, translate } from '../i18n';
import {
  addNotification,
  clearNotifications,
  clearStoredUser,
  DEFAULT_PREFERENCES,
  getHistory,
  getLearnProgress,
  getNotifications,
  getPreferences,
  getSavedReports,
  getStoredUser,
  markAllNotificationsRead,
  saveLearnProgress,
  savePreferences,
  saveStoredUser,
  toggleSavedReport,
} from '../services/storage';
import { fetchServerHealth } from '../services/api';
import {
  collectGenuineNotificationUpdates,
  dispatchSystemNotificationIfSupported,
} from '../services/notifications';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [prefs, setPrefs] = useState(DEFAULT_PREFERENCES);
  const [user, setUser] = useState(null);
  const [savedReports, setSavedReports] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [learnProgress, setLearnProgress] = useState({
    readArticles: [],
    passedQuizzes: [],
  });
  const [historyStats, setHistoryStats] = useState({
    totalScans: 0,
    suspiciousCount: 0,
    safeCount: 0,
    recentScans: [],
  });
  const [serverHealth, setServerHealth] = useState({ ok: false, database: 'checking' });
  const [isAppReady, setIsAppReady] = useState(false);
  const [sharedContext, setSharedContext] = useState(null); // Ephemeral { text, mode, source }
  const [latestScanResult, setLatestScanResult] = useState(null); // Ephemeral latest result for voice readout

  const refreshDashboardData = useCallback(async () => {
    let loadedPrefs = null;
    try {
      const [prefsResult, history, saved, notifs, storedUser, progress] = await Promise.all([
        getPreferences(),
        getHistory(),
        getSavedReports(),
        getNotifications(),
        getStoredUser(),
        getLearnProgress(),
      ]);
      loadedPrefs = prefsResult;

      setPrefs(loadedPrefs);
      setSavedReports(saved);
      setNotifications(notifs);
      setUser(storedUser);
      setLearnProgress(progress);

      const totalScans = history.length;
      const suspiciousCount = history.filter(
        (item) =>
          item?.analysis?.severity === 'danger' || item?.analysis?.severity === 'warning'
      ).length;
      const safeCount = history.filter(
        (item) => item?.analysis?.severity === 'safe'
      ).length;

      setHistoryStats({
        totalScans,
        suspiciousCount,
        safeCount,
        recentScans: history.slice(0, 3),
      });
    } finally {
      setIsAppReady(true);
    }

    // Run backend health check non-blocking after essential local initialization completes
    if (loadedPrefs?.useBackendApi) {
      fetchServerHealth(loadedPrefs.apiUrl)
        .then((health) => setServerHealth(health))
        .catch(() => setServerHealth({ ok: false, database: 'unreachable' }));
    } else {
      setServerHealth({ ok: false, database: 'on-device-only' });
    }
  }, []);

  useEffect(() => {
    const startupFailsafe = setTimeout(() => {
      setIsAppReady(true);
    }, 1200);

    refreshDashboardData().finally(() => clearTimeout(startupFailsafe));

    return () => clearTimeout(startupFailsafe);
  }, [refreshDashboardData]);

  async function toggleTheme() {
    const nextMode = prefs.themeMode === 'light' ? 'dark' : 'light';
    const updated = await savePreferences({ themeMode: nextMode });
    if (updated) setPrefs(updated);
  }

  async function setLanguage(langCode) {
    const updated = await savePreferences({ language: langCode });
    if (updated) setPrefs(updated);
  }

  async function updatePrefs(partial) {
    const updated = await savePreferences(partial);
    if (updated) setPrefs(updated);
    return updated;
  }

  async function loginUser(userData) {
    setUser(userData);
    await saveStoredUser(userData);
  }

  async function logoutUser() {
    setUser(null);
    await clearStoredUser();
  }

  async function toggleSaveReport(entry) {
    const res = await toggleSavedReport(entry);
    if (res) {
      setSavedReports(res.savedReports);
      return res.isSaved;
    }
    return false;
  }

  function isReportSaved(inputText) {
    return savedReports.some((item) => item.inputText === inputText);
  }

  async function pushNotification(item) {
    if (prefs.notificationsEnabled === false) return;
    const updated = await addNotification(item);
    if (updated) setNotifications(updated);
    await dispatchSystemNotificationIfSupported(item, prefs);
  }

  async function syncNotificationCenter() {
    const newUpdates = await collectGenuineNotificationUpdates({
      apiUrl: prefs.apiUrl,
      useBackendApi: prefs.useBackendApi,
      existingNotifications: notifications,
      notificationsEnabled: prefs.notificationsEnabled !== false,
    });
    let latest = notifications;
    for (const item of newUpdates) {
      const updated = await addNotification(item);
      if (updated) latest = updated;
    }
    if (newUpdates.length > 0) {
      setNotifications(latest);
    }
    return newUpdates.length;
  }

  async function markNotificationsRead() {
    const updated = await markAllNotificationsRead();
    if (updated) setNotifications(updated);
  }

  async function clearAllNotifications() {
    const updated = await clearNotifications();
    if (updated) setNotifications(updated);
  }

  async function markArticleRead(articleId) {
    if (learnProgress.readArticles.includes(articleId)) return;
    const next = {
      ...learnProgress,
      readArticles: [...learnProgress.readArticles, articleId],
    };
    setLearnProgress(next);
    await saveLearnProgress(next);
  }

  async function markQuizPassed(quizId) {
    if (learnProgress.passedQuizzes.includes(quizId)) return;
    const next = {
      ...learnProgress,
      passedQuizzes: [...learnProgress.passedQuizzes, quizId],
    };
    setLearnProgress(next);
    await saveLearnProgress(next);
  }

  const language = prefs.language || 'en';
  const colors = getThemeColors(prefs.themeMode);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const t = useCallback((key) => translate(language, key), [language]);
  const localizeResult = useCallback(
    (analysis) => localizeAnalysis(analysis, language),
    [language]
  );

  return (
    <AppContext.Provider
      value={{
        prefs,
        updatePrefs,
        themeMode: prefs.themeMode || 'dark',
        colors,
        toggleTheme,
        language,
        setLanguage,
        t,
        localizeResult,
        user,
        loginUser,
        logoutUser,
        savedReports,
        toggleSaveReport,
        isReportSaved,
        notifications,
        unreadCount,
        pushNotification,
        syncNotificationCenter,
        markNotificationsRead,
        clearAllNotifications,
        learnProgress,
        markArticleRead,
        markQuizPassed,
        historyStats,
        serverHealth,
        isAppReady,
        refreshDashboardData,
        sharedContext,
        setSharedContext,
        latestScanResult,
        setLatestScanResult,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
