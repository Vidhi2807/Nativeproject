import { Platform } from 'react-native';
import appConfig from '../../app.json';
import { fetchCommunityReports, fetchCommunitySummary } from './api';
import { getLocalReports } from './storage';

export const NOTIFICATION_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'scam_alert', label: 'Scam Alerts' },
  { id: 'safety_update', label: 'Safety Updates' },
  { id: 'report_status', label: 'Report Status' },
  { id: 'announcement', label: 'Announcements' },
];

export function getNotificationCategoryLabel(category) {
  switch (category) {
    case 'scam_alert':
      return 'Scam Alert';
    case 'safety_update':
      return 'Safety Update';
    case 'report_status':
      return 'Report Status';
    case 'announcement':
      return 'Announcement';
    default:
      return 'Safety Update';
  }
}

/**
 * Checks whether native Expo Notifications are configured and supported
 * in the current project configuration without requesting unnecessary OS permissions.
 */
export function getExpoNotificationSupportStatus() {
  const plugins = appConfig?.expo?.plugins || [];
  const hasExpoPlugin = plugins.some((p) => {
    const name = Array.isArray(p) ? p[0] : p;
    return name === 'expo-notifications';
  });

  // In Expo Go on Android SDK 53+, remote push notifications require a development/production build.
  // Additionally, expo-notifications is only used if explicitly configured in app.json & dependencies.
  const expoNotificationsConfigured = Boolean(hasExpoPlugin);

  return {
    inAppCenterActive: true,
    expoNotificationsConfigured,
    platform: Platform.OS,
    reason: expoNotificationsConfigured
      ? 'Expo Notifications plugin configured.'
      : 'Using In-App Notification Center. Native OS/Expo push notifications are skipped because expo-notifications is not configured for Expo Go and requires a development/production build.',
  };
}

/**
 * Placeholder-safe guard for system notifications:
 * Only dispatches an OS notification when Expo Notifications is configured, supported,
 * and permitted by user settings. Never generates fake alerts.
 */
export async function dispatchSystemNotificationIfSupported(_item, prefs) {
  if (prefs?.notificationsEnabled === false) return false;
  const support = getExpoNotificationSupportStatus();
  if (!support.expoNotificationsConfigured) {
    return false;
  }
  return false;
}

/**
 * Fetches genuine safety awareness updates and submission status changes
 * from the ScamCheck backend (when enabled and reachable). Never invents fake alerts.
 */
export async function collectGenuineNotificationUpdates({
  apiUrl,
  useBackendApi,
  existingNotifications = [],
  notificationsEnabled = true,
}) {
  if (!notificationsEnabled || !useBackendApi) {
    return [];
  }

  const updates = [];
  const existingSignatures = new Set(
    existingNotifications.map((n) => `${n.category || 'safety_update'}::${n.title}::${n.body}`)
  );

  const [summary, reportsRes, localReports] = await Promise.all([
    fetchCommunitySummary(apiUrl),
    fetchCommunityReports(apiUrl, 'All'),
    getLocalReports(),
  ]);

  if (summary?.ok && Array.isArray(summary.safetyAlerts) && summary.safetyAlerts.length > 0) {
    const primaryAlert = summary.safetyAlerts[0];
    const entry = {
      title: 'Community Safety Awareness Update',
      body: primaryAlert,
      severity: 'warning',
      category: 'safety_update',
    };
    const sig = `${entry.category}::${entry.title}::${entry.body}`;
    if (!existingSignatures.has(sig)) {
      updates.push(entry);
      existingSignatures.add(sig);
    }
  }

  if (reportsRes?.ok && Array.isArray(reportsRes.reports) && localReports.length > 0) {
    for (const mine of localReports) {
      if (!mine?._id || String(mine._id).startsWith('local-')) continue;
      const remoteMatch = reportsRes.reports.find((r) => String(r._id) === String(mine._id));
      if (!remoteMatch) continue;

      if (remoteMatch.moderationStatus && remoteMatch.moderationStatus !== mine.moderationStatus) {
        const entry = {
          title: 'Report Status Updated',
          body: `Your report "${mine.title}" status is now: ${remoteMatch.moderationStatus}.`,
          severity: 'info',
          category: 'report_status',
        };
        const sig = `${entry.category}::${entry.title}::${entry.body}`;
        if (!existingSignatures.has(sig)) {
          updates.push(entry);
          existingSignatures.add(sig);
        }
      }
    }
  }

  return updates;
}
