# ScamCheck — Automatic SMS Detection Technical & Google Play Compliance Plan

## 1. Current Status & Eligibility Assessment

**Status:** **Disabled (Intentional & Policy-Compliant)**  
Manual scanning (**Scan Message** and **Scan Suspicious Link** with clipboard paste) remains fully operational and does **not** require sensitive OS permissions.

Automatic background SMS detection is **not implemented** in the current Expo Go build because:

1. **Google Play Restricted SMS Permissions Policy (`READ_SMS`, `RECEIVE_SMS`):**
   - Google Play strictly limits access to SMS and Call Log permissions to prevent financial fraud and unauthorized data collection.
   - An app may only use `READ_SMS` / `RECEIVE_SMS` if:
     - It acts as the device's **Default SMS Handler** (`RoleManager.ROLE_SMS` on Android 10+), which requires full messaging app functionality (sending, receiving, managing threads), **OR**
     - It qualifies under a tightly audited Google Play **Anti-Spam / Caller ID & Spam Blocking exception**, where scam detection is the app's primary core functionality and passes manual Google Play Console declaration review.
2. **Ineligibility of Android OTP-Only APIs for General Scam Scanning:**
   - **SMS Retriever API** and **SMS User Consent API** do not require `READ_SMS`, but they only retrieve a single consent-approved OTP or app-hashed message — they cannot passively scan arbitrary incoming SMS messages from unknown senders in the background.
3. **Expo Go Runtime Constraints:**
   - ScamCheck currently runs inside **Expo Go** (`app.json` declares no restricted SMS permissions). Expo Go does not allow custom Android `BroadcastReceiver` components or restricted `READ_SMS`/`RECEIVE_SMS` manifest declarations.

---

## 2. Why ScamCheck Does Not Request SMS Permissions Today

- Requesting `READ_SMS` / `RECEIVE_SMS` without a Default SMS Handler workflow or approved Google Play Permissions Declaration causes immediate Google Play Store rejection and unnecessary privacy risk.
- Keeping SMS analysis **user-initiated** (copy/paste or Share intent into ScamCheck) ensures:
  - Zero background reading of private OTPs or bank alerts.
  - Full compliance with Google Play policies and Expo Go.
  - Complete compatibility with ScamCheck's local rule analyzer and backend API.

---

## 3. Future Compliant Implementation Architecture

When ScamCheck transitions from an Expo Go project to a standalone production Android release intended for automated SMS filtering:

### Step 1 — Prebuild / Native Android Module (`expo prebuild`)
- Keep `frontend/src/services/smsMonitor.js` as the stable JS interface (`getAutoSmsEligibility()`, `analyzeIncomingSmsIfPermitted()`).
- Add a dedicated Expo Config Plugin / React Native Kotlin native module registering an `SMS_RECEIVED` `BroadcastReceiver` (only inside custom dev/production builds).

### Step 2 — Privacy-First On-Device Processing Pipeline
- Pipe incoming SMS text directly into ScamCheck's **local deterministic rule engine** (`frontend/src/utils/scamAnalyzer.js`) **on-device** first.
- Mask OTPs, phone numbers, and UPI IDs automatically (`maskSensitiveForHistory`) before storing any local warning.
- **Never** upload incoming SMS text to MongoDB or external servers automatically in the background unless the user explicitly taps **"Report Scam"**.

### Step 3 — Prominent Disclosure, Runtime Consent & Role Selection
- Show a full-screen **Prominent Disclosure** explaining exactly what SMS data is checked locally, that personal OTPs are not stored or uploaded, and that the feature is strictly opt-in.
- Only after explicit acceptance, request `RECEIVE_SMS` (or prompt `RoleManager.ROLE_SMS` if evolving into a Default SMS app).

### Step 4 — Google Play Console Compliance Submission
- Audit Android's **Merged Manifest** to confirm no third-party SDK introduces extra SMS/Call Log permissions.
- Submit the **Permissions Declaration Form** under the Spam Detection / Caller ID & Blocking exception (or Default SMS Handler if full messaging features are added).
- Record and attach the required walkthrough video demonstrating prominent disclosure, opt-in toggle, on-device scam flagging, and notification behavior.

### Step 5 — Alert Dispatch
- If local score >= scam threshold (`severity === 'danger'`), trigger a high-priority local notification via configured `expo-notifications` channel with non-clickable warning details, without automatically opening URLs.
