import { Platform } from 'react-native';

/**
 * Future-Compatible Automatic SMS Detection Interface
 *
 * IMPORTANT COMPLIANCE STATUS:
 * - Automatic background SMS reading is NOT enabled in this version.
 * - Android & Google Play restrict RECEIVE_SMS and READ_SMS permissions to apps
 *   that either hold the Default SMS Handler role (ROLE_SMS) or pass strict
 *   Google Play Console Permissions Declaration review for anti-spam/caller-ID.
 * - Expo Go does not support custom native BroadcastReceivers or restricted SMS roles.
 *
 * No SMS permissions are requested in app.json or at runtime. Manual scanning
 * (paste/share into Scan Message) remains 100% policy-compliant and active.
 */

export function getAutoSmsEligibility() {
  return {
    supported: false,
    statusLabel: 'Not Eligible in Expo Go / Pre-Declaration Build',
    platform: Platform.OS,
    manualScanAvailable: true,
    reasons: [
      'Expo Go cannot declare Android READ_SMS / RECEIVE_SMS permissions or register native BroadcastReceivers.',
      'Google Play restricts SMS permissions unless the app is the Default SMS Handler (RoleManager.ROLE_SMS) or receives explicit Play Console exception approval for spam/scam filtering.',
      'Android SMS User Consent / SMS Retriever APIs only work for single-message OTP consent flows, not silent inbox-wide scam scanning.',
    ],
    prerequisitesForFutureRelease: [
      'Move from Expo Go to a custom native Development/Production build (npx expo prebuild) with an explicit Kotlin BroadcastReceiver module.',
      'Process incoming SMS text strictly on-device first using ScamCheck rule engine (never upload inbox messages without explicit opt-in consent).',
      'Display a Prominent In-App Disclosure and obtain runtime consent before requesting Android permissions or RoleManager approval.',
      'Complete the Google Play Console SMS Permissions Declaration form and provide a verification video showing core scam-filtering utility.',
    ],
  };
}

/**
 * Future adapter hook for when a native build + Google Play approval are present.
 * Currently acts as a safe no-op returning the eligibility check.
 */
export async function analyzeIncomingSmsIfPermitted(_smsBody) {
  const eligibility = getAutoSmsEligibility();
  return {
    executed: false,
    eligibility,
  };
}
